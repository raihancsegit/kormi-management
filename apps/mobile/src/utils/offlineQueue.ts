import AsyncStorage from '@react-native-async-storage/async-storage';
import { CadreUser } from '../types';

const SESSION_KEY = 'kormi_mobile_user_session_v1';
const OFFLINE_QUEUE_KEY = 'kormi_mobile_offline_queue_v1';
const API_BASE_KEY = 'kormi_mobile_api_base_v1';
const AUTH_TOKEN_KEY = 'kormi_mobile_auth_token_v1';
const DISGUISE_PIN_KEY = 'kormi_mobile_disguise_pin_v1';
const PASSKEY_CONFIG_KEY = 'kormi_mobile_passkey_config_v1';
const THEME_MODE_KEY = 'kormi_mobile_theme_mode_v1';
const KNOWN_SOCIAL_ACCOUNTS_KEY = 'kormi_mobile_known_social_accounts_v1';

export async function saveThemeMode(mode: 'dark' | 'light'): Promise<void> {
  try {
    await AsyncStorage.setItem(THEME_MODE_KEY, mode);
  } catch {}
}

export async function loadThemeMode(): Promise<'dark' | 'light'> {
  try {
    const val = await AsyncStorage.getItem(THEME_MODE_KEY);
    return val === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export interface PasskeyConfig {
  enabled: boolean;
  passkeyHash: string;
  passkeyLength: number;
  duressHash?: string; // Optional Decoy/Duress PIN: silently wipes local data & sends SOS!
  biometricEnabled: boolean;
  autoLockSeconds: number; // 0 = immediate on background, 60 = 1 min, 300 = 5 min
}

export const DEFAULT_PASSKEY_CONFIG: PasskeyConfig = {
  enabled: false,
  passkeyHash: '',
  passkeyLength: 4,
  duressHash: '',
  biometricEnabled: true,
  autoLockSeconds: 0,
};

// Lightweight salted deterministic hash so raw passkey is never stored in plain text
export function hashPasskey(rawPin: string): string {
  const salted = `AL-KORMI-PASSKEY-2026::${rawPin.trim()}::JOY-BANGLA`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export async function savePasskeyConfig(cfg: PasskeyConfig): Promise<void> {
  try {
    await AsyncStorage.setItem(PASSKEY_CONFIG_KEY, JSON.stringify(cfg));
  } catch {}
}

export async function loadPasskeyConfig(): Promise<PasskeyConfig> {
  try {
    const raw = await AsyncStorage.getItem(PASSKEY_CONFIG_KEY);
    if (!raw) return DEFAULT_PASSKEY_CONFIG;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PASSKEY_CONFIG, ...parsed };
  } catch {
    return DEFAULT_PASSKEY_CONFIG;
  }
}

export async function saveDisguisePin(pin: string): Promise<void> {
  try {
    await AsyncStorage.setItem(DISGUISE_PIN_KEY, pin.trim() || '1971');
  } catch {}
}

export async function loadDisguisePin(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(DISGUISE_PIN_KEY)) || '1971';
  } catch {
    return '1971';
  }
}

export async function clearLocalPrivacyCache(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([OFFLINE_QUEUE_KEY]);
  } catch {}
}

// Complete Remote Kill-Switch / Duress PIN Local Data Wipe
export async function wipeAllSensitiveLocalData(): Promise<void> {
  try {
    await AsyncStorage.multiRemove([
      SESSION_KEY,
      AUTH_TOKEN_KEY,
      OFFLINE_QUEUE_KEY,
      PASSKEY_CONFIG_KEY,
      KNOWN_SOCIAL_ACCOUNTS_KEY,
    ]);
  } catch {}
}

// Persistent Remembered Google / Facebook Accounts (Survives normal logout so re-login NEVER forces re-signup!)
export async function loadKnownSocialAccounts(): Promise<CadreUser[]> {
  try {
    const raw = await AsyncStorage.getItem(KNOWN_SOCIAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CadreUser[]) : [];
  } catch {
    return [];
  }
}

export async function rememberSocialAccount(user: CadreUser): Promise<void> {
  try {
    const email = (user?.email || '').trim().toLowerCase();
    if (!email) return;
    const list = await loadKnownSocialAccounts();
    const filtered = list.filter((u) => (u.email || '').trim().toLowerCase() !== email);
    const next = [{ ...user, email }, ...filtered].slice(0, 10);
    await AsyncStorage.setItem(KNOWN_SOCIAL_ACCOUNTS_KEY, JSON.stringify(next));
  } catch {}
}

export async function findKnownSocialAccountByEmail(email: string): Promise<CadreUser | null> {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return null;
  const list = await loadKnownSocialAccounts();
  return list.find((u) => (u.email || '').trim().toLowerCase() === clean) || null;
}

export async function saveAuthToken(token: string | null): Promise<void> {
  try {
    if (token) await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    else await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore
  }
}

export async function loadAuthToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function saveCustomApiBase(url: string): Promise<void> {
  try {
    await AsyncStorage.setItem(API_BASE_KEY, url);
  } catch {
    // ignore
  }
}

export async function loadCustomApiBase(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(API_BASE_KEY);
  } catch {
    return null;
  }
}

export interface OfflineQueuedItem {
  id: string;
  endpoint: string;
  method: 'POST' | 'PATCH' | 'PUT';
  body: any;
  labelBn: string;
  createdAt: string;
}

export async function saveUserSession(user: CadreUser): Promise<void> {
  try {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(user));
    if (user?.email) {
      await rememberSocialAccount(user);
    }
  } catch {
    // ignore storage errors
  }
}

export async function loadUserSession(): Promise<CadreUser | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.id ? (parsed as CadreUser) : null;
  } catch {
    return null;
  }
}

export async function clearUserSession(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export async function getOfflineQueue(): Promise<OfflineQueuedItem[]> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as OfflineQueuedItem[]) : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineRequest(
  item: Omit<OfflineQueuedItem, 'id' | 'createdAt'>
): Promise<number> {
  const existing = await getOfflineQueue();
  const next: OfflineQueuedItem[] = [
    ...existing,
    {
      ...item,
      id: `off-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
    },
  ];
  try {
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next.length;
}

export async function flushOfflineQueue(
  apiBase: string
): Promise<{ syncedCount: number; remainingCount: number }> {
  const queue = await getOfflineQueue();
  if (queue.length === 0) return { syncedCount: 0, remainingCount: 0 };

  const remaining: OfflineQueuedItem[] = [];
  let syncedCount = 0;

  for (const item of queue) {
    try {
      const res = await fetch(`${apiBase}${item.endpoint}`, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          'bypass-tunnel-reminder': 'true',
        },
        body: JSON.stringify(item.body),
      });
      if (res.ok) {
        syncedCount += 1;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  try {
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  } catch {
    // ignore
  }

  return { syncedCount, remainingCount: remaining.length };
}
