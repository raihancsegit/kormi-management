import * as crypto from 'crypto';
import * as http from 'http';
import { UserRole } from '@kormi/shared-types';

const ENV_JWT_SECRET = process.env.KORMI_JWT_SECRET?.trim();
if (process.env.NODE_ENV === 'production' && !ENV_JWT_SECRET) {
  throw new Error('CRITICAL SECURITY ERROR: KORMI_JWT_SECRET must be set in production!');
}
const TOKEN_SECRET =
  ENV_JWT_SECRET ||
  crypto.createHash('sha256').update('KormiShakti-OS-Local-Dev-HMAC-2026-Key').digest('hex');

export const MAX_BODY_BYTES = 6 * 1024 * 1024; // 6 MB Anti-DoS cap

export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(self), camera=(self), microphone=(self)',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
};

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export function signAuthToken(userId: string, role: UserRole): string {
  const payload: AuthTokenPayload = {
    sub: userId,
    role,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAuthToken(authHeader?: string): AuthTokenPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthTokenPayload;
    if (!payload.sub || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// Sliding-Window Rate Limiter (Anti-Brute-Force / Anti-DDoS)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function getClientIp(req: http.IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

export function checkRateLimit(
  ip: string,
  bucket: 'auth' | 'write' | 'read'
): { allowed: boolean; retryAfterSec: number } {
  const limits = { auth: 40, write: 150, read: 400 };
  const windowMs = 60_000;
  const key = `${ip}:${bucket}`;
  const now = Date.now();
  const entry = rateBuckets.get(key);

  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > limits[bucket]) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

// Periodic cleanup so rateBuckets never grows unbounded
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateBuckets.entries()) {
    if (now > v.resetAt) rateBuckets.delete(k);
  }
}, 120_000).unref();

// Deep XSS & Prototype-Pollution Sanitizer (preserves Bengali text & valid data:image URLs)
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizeString(str: string): string {
  // Allow clean base64 image/audio data URLs untouched after strict header validation
  if (/^data:(image\/(jpeg|jpg|png|webp|gif)|audio\/(webm|mpeg|mp4|ogg|wav));base64,[A-Za-z0-9+/=]+$/i.test(str)) {
    return str;
  }
  return str
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/<\s*(iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/vbscript\s*:/gi, '')
    .replace(/\son[a-z]+\s*=/gi, ' ')
    .replace(/[<>]/g, (ch) => (ch === '<' ? '&lt;' : '&gt;'));
}

export function sanitizePayload(input: any, depth = 0): any {
  if (depth > 8 || input === null || input === undefined) return input;
  if (typeof input === 'string') return sanitizeString(input);
  if (typeof input !== 'object') return input;
  if (Array.isArray(input)) return input.map((item) => sanitizePayload(item, depth + 1));

  const clean: Record<string, any> = {};
  for (const key of Object.keys(input)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    clean[key] = sanitizePayload(input[key], depth + 1);
  }
  return clean;
}

export function isValidImageUrl(url?: string): boolean {
  if (!url) return true;
  if (url.length > 3_500_000) return false; // Max ~2.5MB base64 avatar
  if (/^https?:\/\/[^\s<>"]+$/i.test(url)) return true;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(url)) return true;
  return false;
}

// =========================================================================
// AES-256-GCM AT-REST ENCRYPTION FOR SENSITIVE DISK STORES (DETENTIONS / AUDIT / DOSSIERS)
// =========================================================================
const AT_REST_KEY = crypto
  .createHash('sha256')
  .update(process.env.KORMI_STORAGE_SECRET || 'KormiShakti-AES256-GCM-AtRest-2026-Key')
  .digest();

export function encryptJsonAtRest(data: unknown): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', AT_REST_KEY, iv);
  const plain = Buffer.from(JSON.stringify(data), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return JSON.stringify({
    __enc: 'AES-256-GCM-v1',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64')
  });
}

export function decryptJsonAtRest<T>(rawText: string): T | null {
  try {
    const parsed = JSON.parse(rawText);
    if (parsed && parsed.__enc === 'AES-256-GCM-v1' && parsed.iv && parsed.tag && parsed.data) {
      const iv = Buffer.from(parsed.iv, 'base64');
      const tag = Buffer.from(parsed.tag, 'base64');
      const encrypted = Buffer.from(parsed.data, 'base64');
      const decipher = crypto.createDecipheriv('aes-256-gcm', AT_REST_KEY, iv);
      decipher.setAuthTag(tag);
      const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
      return JSON.parse(decrypted.toString('utf8')) as T;
    }
    // Graceful backward compatibility with legacy plaintext JSON files
    return parsed as T;
  } catch {
    return null;
  }
}
