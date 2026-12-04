import React, { createContext, useContext } from 'react';

export type AppThemeMode = 'dark' | 'light';

export interface ThemePalette {
  mode: AppThemeMode;
  isLight: boolean;
  bg: string;
  surface: string;
  card: string;
  cardAlt: string;
  modalBg: string;
  inputBg: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSub: string;
  textMuted: string;
  accent: string;
  accentSoftBg: string;
  accentBorder: string;
  danger: string;
  dangerBg: string;
  warning: string;
  warningBg: string;
  chipBg: string;
  chipText: string;
  overlayBg: string;
  placeholder: string;
  statusBarStyle: 'light-content' | 'dark-content';
}

export const DARK_PALETTE: ThemePalette = {
  mode: 'dark',
  isLight: false,
  bg: '#03140f',
  surface: '#061d16',
  card: '#0a271e',
  cardAlt: '#071f18',
  modalBg: '#061d16',
  inputBg: '#041610',
  border: '#12392c',
  borderSubtle: '#0d2e23',
  text: '#f8fafc',
  textSub: '#d1fae5',
  textMuted: '#94a3b8',
  accent: '#006A4E',
  accentSoftBg: 'rgba(0,106,78,0.22)',
  accentBorder: 'rgba(11,138,99,0.5)',
  danger: '#F42A41',
  dangerBg: 'rgba(244,42,65,0.16)',
  warning: '#f59e0b',
  warningBg: 'rgba(245,158,11,0.14)',
  chipBg: '#0a271e',
  chipText: '#e2e8f0',
  overlayBg: 'rgba(3,20,15,0.86)',
  placeholder: '#64748b',
  statusBarStyle: 'light-content'
};

export const LIGHT_PALETTE: ThemePalette = {
  mode: 'light',
  isLight: true,
  bg: '#f2f7f4',
  surface: '#ffffff',
  card: '#ffffff',
  cardAlt: '#f7fbf8',
  modalBg: '#ffffff',
  inputBg: '#f8fafc',
  border: '#c6dfd2',
  borderSubtle: '#e0efe7',
  text: '#0f172a',
  textSub: '#334155',
  textMuted: '#475569',
  accent: '#006A4E',
  accentSoftBg: '#e8f5ef',
  accentBorder: '#5bbd93',
  danger: '#F42A41',
  dangerBg: '#fff1f2',
  warning: '#d97706',
  warningBg: '#fffbeb',
  chipBg: '#edf6f1',
  chipText: '#0f172a',
  overlayBg: 'rgba(3,20,15,0.52)',
  placeholder: '#94a3b8',
  statusBarStyle: 'dark-content'
};

// In Dark Mode, harmonise legacy slate hexes to deep Awami League emblem green obsidian (#03140f / #0a271e / #12392c)
const DARK_EMBLEM_BG_MAP: Record<string, string> = {
  '#050814': '#03140f',
  '#060a17': '#03140f',
  '#070c1a': '#041610',
  '#080d1a': '#03140f',
  '#080e1d': '#061d16',
  '#090f20': '#061d16',
  '#0a1022': '#061d16',
  '#0b1224': '#082219',
  '#0f172a': '#0a271e',
  '#111827': '#0a271e',
  '#172033': '#0d2e23',
  '#1e293b': '#12392c',
};

const DARK_EMBLEM_BORDER_MAP: Record<string, string> = {
  '#1e293b': '#12392c',
  '#172033': '#0d2e23',
  '#334155': '#1b4b3b',
  '#0f172a': '#12392c',
};

// Recursively remap hardcoded dark hex colors inside any StyleSheet or inline style object
// when Light Mode is active — guaranteeing ZERO black/dark bodies, cards, inputs, or modals anywhere!
const DARK_BG_MAP: Record<string, string> = {
  '#050814': '#eef2f6',
  '#040711': '#eef2f6',
  '#060a17': '#eef2f6',
  '#070c1a': '#f1f5f9',
  '#080d1a': '#f8fafc',
  '#080e1d': '#ffffff',
  '#090f20': '#f8fafc',
  '#0a1022': '#ffffff',
  '#0a1122': '#ffffff',
  '#0a1120': '#ffffff',
  '#0b1120': '#ffffff',
  '#0b1224': '#ffffff',
  '#0b1326': '#ffffff',
  '#0c1324': '#ffffff',
  '#0d1527': '#ffffff',
  '#0f172a': '#ffffff',
  '#111827': '#ffffff',
  '#111c33': '#f8fafc',
  '#131c31': '#f8fafc',
  '#172033': '#f1f5f9',
  '#1e293b': '#e2e8f0',
  '#061c17': '#ecfdf5',
  '#071b16': '#ecfdf5',
  '#06211b': '#ecfdf5',
  '#052e20': '#ecfdf5',
  '#052e16': '#ecfdf5',
  '#1a0b0e': '#fff1f2',
  '#1f090e': '#fff1f2',
  '#1f1206': '#fffbeb',
  '#171026': '#f5f3ff',
  '#0c1a2e': '#eff6ff',
  '#0d1b2a': '#eff6ff',
  '#12192b': '#f8fafc',
  '#141d33': '#f8fafc'
};

const DARK_BORDER_MAP: Record<string, string> = {
  '#1e293b': '#cbd5e1',
  '#172033': '#e2e8f0',
  '#263449': '#cbd5e1',
  '#334155': '#cbd5e1',
  '#0f172a': '#cbd5e1',
  '#064e3b': '#6ee7b7',
  '#065f46': '#6ee7b7',
  '#14532d': '#86efac',
  '#7f1d1d': '#fda4af',
  '#881337': '#fda4af',
  '#78350f': '#fcd34d',
  '#312e81': '#a5b4fc',
  '#1e3a8a': '#93c5fd',
  '#1e40af': '#93c5fd'
};

const LIGHT_TEXT_ON_DARK_MAP: Record<string, string> = {
  '#ffffff': '#0f172a',
  '#fff': '#0f172a',
  '#f8fafc': '#0f172a',
  '#f1f5f9': '#0f172a',
  '#e2e8f0': '#1e293b',
  '#cbd5e1': '#334155',
  '#94a3b8': '#475569',
  '#6ee7b7': '#047857',
  '#a7f3d0': '#047857',
  '#34d399': '#047857',
  '#93c5fd': '#1d4ed8',
  '#bfdbfe': '#1d4ed8',
  '#60a5fa': '#1d4ed8',
  '#fcd34d': '#b45309',
  '#fde68a': '#b45309',
  '#fbbf24': '#b45309',
  '#fda4af': '#be123c',
  '#fecdd3': '#be123c',
  '#fb7185': '#be123c',
  '#c4b5fd': '#6d28d9',
  '#ddd6fe': '#6d28d9',
  '#a78bfa': '#6d28d9',
  '#67e8f9': '#0e7490'
};

// Saturated solid button backgrounds where white text MUST stay white!
const SOLID_COLORED_BG = new Set([
  '#006a4e',
  '#047857',
  '#059669',
  '#10b981',
  '#e11d48',
  '#f43f5e',
  '#dc2626',
  '#ef4444',
  '#2563eb',
  '#3b82f6',
  '#1d4ed8',
  '#7c3aed',
  '#8b5cf6',
  '#6d28d9',
  '#d97706',
  '#f59e0b',
  '#ea580c',
  '#0891b2',
  '#0284c7',
  '#16a34a',
  '#0f766e',
  '#be123c',
  '#991b1b',
  '#b91c1c',
  '#1877f2',
  '#4f46e5',
  '#4338ca'
]);

/**
 * Transforms any dark-designed StyleSheet object into a crisp, high-contrast
 * Light Mode StyleSheet automatically while preserving saturated colored buttons!
 */
export function adaptStylesForTheme<T extends Record<string, any>>(
  baseStyles: T,
  isLight: boolean
): T {
  const out: Record<string, any> = {};
  for (const key of Object.keys(baseStyles)) {
    const orig = baseStyles[key];
    if (!orig || typeof orig !== 'object') {
      out[key] = orig;
      continue;
    }
    const next: Record<string, any> = { ...orig };
    const bgLower = typeof orig.backgroundColor === 'string' ? orig.backgroundColor.trim().toLowerCase() : '';
    const borderLower = typeof orig.borderColor === 'string' ? orig.borderColor.trim().toLowerCase() : '';

    if (!isLight) {
      if (bgLower && DARK_EMBLEM_BG_MAP[bgLower]) next.backgroundColor = DARK_EMBLEM_BG_MAP[bgLower];
      if (borderLower && DARK_EMBLEM_BORDER_MAP[borderLower]) next.borderColor = DARK_EMBLEM_BORDER_MAP[borderLower];
      out[key] = next;
      continue;
    }

    const isSolidButton = SOLID_COLORED_BG.has(bgLower);

    if (bgLower && DARK_BG_MAP[bgLower]) {
      next.backgroundColor = DARK_BG_MAP[bgLower];
    } else if (bgLower.startsWith('rgba(')) {
      // Soften dark translucent overlays/tints for light surfaces
      if (bgLower.includes('15, 23, 42') || bgLower.includes('15,23,42') || bgLower.includes('2, 6, 23') || bgLower.includes('2,6,23')) {
        next.backgroundColor = bgLower.includes('0.9') || bgLower.includes('0.8') ? 'rgba(3,20,15,0.5)' : '#edf6f1';
      } else if (bgLower.includes('255,255,255') || bgLower.includes('255, 255, 255')) {
        next.backgroundColor = '#edf6f1';
      }
    }

    if (borderLower && DARK_BORDER_MAP[borderLower]) {
      next.borderColor = DARK_BORDER_MAP[borderLower];
    }
    const borderBottomLower = typeof orig.borderBottomColor === 'string' ? orig.borderBottomColor.trim().toLowerCase() : '';
    if (borderBottomLower && DARK_BORDER_MAP[borderBottomLower]) {
      next.borderBottomColor = DARK_BORDER_MAP[borderBottomLower];
    }
    const borderTopLower = typeof orig.borderTopColor === 'string' ? orig.borderTopColor.trim().toLowerCase() : '';
    if (borderTopLower && DARK_BORDER_MAP[borderTopLower]) {
      next.borderTopColor = DARK_BORDER_MAP[borderTopLower];
    }

    // Remap light text colors to dark ink — EXCEPT on text styles explicitly named for buttons/badges on solid colored backgrounds!
    const keyLower = key.toLowerCase();
    const isWhiteOnColorKey =
      isSolidButton ||
      keyLower.includes('btntext') ||
      keyLower.includes('buttontext') ||
      keyLower.includes('btnlbl') ||
      keyLower.includes('activechiptext') ||
      keyLower.includes('tabtextactive') ||
      keyLower.includes('activetext') ||
      keyLower.includes('badge') ||
      keyLower.includes('pilltext') ||
      keyLower.includes('fab') ||
      keyLower.includes('sostext') ||
      keyLower.includes('submittext') ||
      keyLower.includes('sendtext') ||
      keyLower.includes('callbtntext') ||
      keyLower.includes('primarytext') ||
      keyLower.includes('whitetext') ||
      keyLower.includes('bannertext') ||
      keyLower.includes('avatarletter');

    const colorLower = typeof orig.color === 'string' ? orig.color.trim().toLowerCase() : '';
    if (colorLower && !isWhiteOnColorKey && LIGHT_TEXT_ON_DARK_MAP[colorLower]) {
      next.color = LIGHT_TEXT_ON_DARK_MAP[colorLower];
    }

    out[key] = next;
  }
  return out as T;
}

const ThemeContext = createContext<ThemePalette>(DARK_PALETTE);

export const ThemeProvider: React.FC<{ mode: AppThemeMode; children: React.ReactNode }> = ({
  mode,
  children
}) => {
  const palette = mode === 'light' ? LIGHT_PALETTE : DARK_PALETTE;
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemePalette {
  return useContext(ThemeContext);
}
