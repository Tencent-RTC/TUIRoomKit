import { useSyncExternalStore } from 'react';
import { i18n } from './i18n';
import type { IconOverrides } from './icons/names';

export type ThemeName = 'light' | 'dark';

export type UILanguage = 'zh-CN' | 'en-US';

export interface ThemeOptions {
  /** Also the theme the colors below belong to; defaults to the current theme. */
  themeStyle?: ThemeName;
  primaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
}

export type ThemeColors = Pick<ThemeOptions, 'primaryColor' | 'backgroundColor' | 'textColor'>;

export interface UIConfig {
  /**
   * A theme name, or the theme object accepted by the previous RoomKit package.
   * Colors only apply while their theme is active, so a light palette never leaks into dark mode.
   */
  theme?: ThemeName | 'auto' | (ThemeColors & { themeStyle?: ThemeName | 'auto' });
  language?: UILanguage;
  fontFamily?: string;
  icons?: IconOverrides;
}

export interface ResolvedUIConfig {
  theme: ThemeName;
  colors: Partial<Record<ThemeName, ThemeColors>>;
  fontFamily?: string;
  icons: IconOverrides;
}

/** Replaced on every change so subscribers can compare by reference. */
let uiConfig: ResolvedUIConfig = {
  theme: 'light',
  colors: {},
  icons: {} as IconOverrides,
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getUIConfig(): ResolvedUIConfig {
  return uiConfig;
}

let systemTheme: MediaQueryList | undefined;

function syncSystemTheme(): void {
  const theme = systemTheme?.matches ? 'dark' : 'light';
  if (uiConfig.theme !== theme) {
    uiConfig = { ...uiConfig, theme };
    listeners.forEach(listener => listener());
  }
}

export function stopFollowingSystemTheme(): void {
  systemTheme?.removeEventListener('change', syncSystemTheme);
  systemTheme = undefined;
}

export function setUIConfig(options: UIConfig): void {
  const next = { ...uiConfig };
  if (options.theme !== undefined) {
    stopFollowingSystemTheme();
    const { themeStyle, ...colors } = typeof options.theme === 'string' ? { themeStyle: options.theme } : options.theme;
    const defined = Object.fromEntries(Object.entries(colors).filter(([, value]) => value !== undefined));
    if (Object.keys(defined).length) {
      const targets: ThemeName[] = themeStyle === 'auto' ? ['light', 'dark'] : [themeStyle ?? next.theme];
      next.colors = { ...next.colors };
      for (const target of targets) {
        next.colors[target] = { ...next.colors[target], ...defined };
      }
    }
    if (themeStyle === 'auto') {
      systemTheme = typeof window === 'undefined' ? undefined : window.matchMedia?.('(prefers-color-scheme: dark)');
      next.theme = systemTheme?.matches ? 'dark' : 'light';
      systemTheme?.addEventListener('change', syncSystemTheme);
    } else if (themeStyle) {
      next.theme = themeStyle;
    }
  }
  if (options.fontFamily !== undefined) {
    next.fontFamily = options.fontFamily;
  }
  if (options.language !== undefined) {
    i18n.changeLanguage(options.language);
  }
  if (options.icons !== undefined) {
    next.icons = { ...uiConfig.icons, ...options.icons };
  }
  const changed = (Object.keys(next) as Array<keyof ResolvedUIConfig>)
    .some(key => next[key] !== uiConfig[key]);
  if (!changed) {
    return;
  }
  uiConfig = next;
  listeners.forEach(listener => listener());
}

export function useUIConfig() {
  const config = useSyncExternalStore(subscribe, getUIConfig, getUIConfig);
  return { uiConfig: config, setUIConfig };
}
