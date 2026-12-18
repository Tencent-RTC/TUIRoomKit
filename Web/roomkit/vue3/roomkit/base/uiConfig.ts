import { reactive } from 'vue';
import { i18n, useI18n } from './i18n';
import type { Language } from './i18n';
import type { IconOverrides } from './icons/names';

export type ThemeName = 'light' | 'dark';
type ThemeMode = ThemeName | 'auto';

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
  theme?: ThemeMode | (ThemeColors & { themeStyle?: ThemeMode });
  language?: UILanguage;
  fontFamily?: string;
  icons?: IconOverrides;
}

export interface ResolvedUIConfig {
  theme: ThemeName;
  readonly language: Language;
  colors: Partial<Record<ThemeName, ThemeColors>>;
  fontFamily?: string;
  icons: IconOverrides;
}

export const uiConfig: ResolvedUIConfig = reactive({
  theme: 'light',
  language: useI18n().language,
  colors: {},
  icons: {} as IconOverrides,
  fontFamily: undefined,
});

let systemTheme: MediaQueryList | undefined;

function syncSystemTheme(): void {
  uiConfig.theme = systemTheme?.matches ? 'dark' : 'light';
}

export function stopFollowingSystemTheme(): void {
  systemTheme?.removeEventListener('change', syncSystemTheme);
  systemTheme = undefined;
}

function applyTheme(theme: NonNullable<UIConfig['theme']>): void {
  stopFollowingSystemTheme();
  const { themeStyle, ...colors } = typeof theme === 'string' ? { themeStyle: theme } : theme;
  const defined = Object.fromEntries(Object.entries(colors).filter(([, value]) => value !== undefined));
  if (Object.keys(defined).length) {
    const targets: ThemeName[] = themeStyle === 'auto' ? ['light', 'dark'] : [themeStyle ?? uiConfig.theme];
    for (const target of targets) {
      uiConfig.colors[target] = { ...uiConfig.colors[target], ...defined };
    }
  }
  if (themeStyle === 'auto') {
    systemTheme = typeof window === 'undefined' ? undefined : window.matchMedia?.('(prefers-color-scheme: dark)');
    syncSystemTheme();
    systemTheme?.addEventListener('change', syncSystemTheme);
  } else if (themeStyle !== undefined) {
    uiConfig.theme = themeStyle;
  }
}

export function setUIConfig(options: UIConfig): void {
  if (options.theme !== undefined) {
    applyTheme(options.theme);
  }
  if (options.fontFamily !== undefined) {
    uiConfig.fontFamily = options.fontFamily;
  }
  if (options.language !== undefined) {
    i18n.changeLanguage(options.language);
  }
  if (options.icons !== undefined) {
    uiConfig.icons = { ...uiConfig.icons, ...options.icons };
  }
}

export function useUIConfig() {
  return { uiConfig, setUIConfig };
}
