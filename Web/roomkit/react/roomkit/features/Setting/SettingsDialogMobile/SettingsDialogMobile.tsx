import { useEffect, useRef, useState } from 'react';
import type { ComponentType } from 'react';
import { createPortal } from 'react-dom';
import { MirrorType, VideoQuality, useDeviceState } from 'tuikit-atomicx-react/room';
import {
  IconCheck,
  IconChevronRightMobile,
  TUISwitch,
  TUIToast,
  useOverlay,
  useUIConfig,
} from '../../../base';
import { i18n, useI18n } from '../../../i18n';
import type { Language } from '../../../i18n';
import type { ThemeName } from '../../../base';
import { STABLE_NETWORK_STATUS, useLocalNetworkStatus } from '../../RoomInfo/LocalNetworkInfoPC/useLocalNetworkStatus';
import type { SettingsItem } from '../GeneralSettings/GeneralSettings';
import './SettingsDialogMobile.scss';

type PickKey = 'resolution' | 'language' | 'theme';
type SettingsPage = PickKey | 'qualityMonitor';
type PickValue = VideoQuality | Language | ThemeName;

interface PickConfig {
  titleKey: string;
  options: Array<{ value: PickValue; labelKey: string }>;
}

const PICKS: Record<PickKey, PickConfig> = {
  resolution: {
    titleKey: 'Settings.Resolution',
    options: [
      { value: VideoQuality.Quality1080P, labelKey: 'Settings.Quality1080P' },
      { value: VideoQuality.Quality720P, labelKey: 'Settings.Quality720P' },
      { value: VideoQuality.Quality540P, labelKey: 'Settings.Quality540P' },
      { value: VideoQuality.Quality360P, labelKey: 'Settings.Quality360P' },
    ],
  },
  language: {
    titleKey: 'Settings.Language',
    options: [
      { value: 'zh-CN', labelKey: 'Settings.LanguageZhCN' },
      { value: 'en-US', labelKey: 'Settings.LanguageEnUS' },
    ],
  },
  theme: {
    titleKey: 'Settings.Theme',
    options: [
      { value: 'light', labelKey: 'Settings.ThemeLight' },
      { value: 'dark', labelKey: 'Settings.ThemeDark' },
    ],
  },
};

const GENERAL_PAGES = ['language', 'theme', 'qualityMonitor'] as const;

/** Long enough for the check mark to register before the list slides back. */
const AUTO_BACK_DELAY = 180;

export interface SettingsDialogMobileProps {
  open: boolean;
  qualityMonitor?: ComponentType;
  hiddenItems?: SettingsItem[];
  onClose?: () => void;
}

export function SettingsDialogMobile(props: SettingsDialogMobileProps) {
  const { open, qualityMonitor: QualityMonitor, hiddenItems = [], onClose } = props;
  const { t, language } = useI18n();
  const generalPages = GENERAL_PAGES.filter(key => !hiddenItems.includes(key) && (key !== 'qualityMonitor' || QualityMonitor));
  const network = useLocalNetworkStatus();
  const { isFrontCamera, localMirrorType, localVideoQuality, switchMirror, updateVideoQuality } = useDeviceState();
  const { uiConfig, setUIConfig } = useUIConfig();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState<SettingsPage | null>(null);
  // Keeps the sub page painted while it slides back out.
  const [renderedPage, setRenderedPage] = useState<SettingsPage | null>(null);
  const backTimerRef = useRef(0);

  // The back camera never mirrors; the switch reads off there and comes back with the front one.
  const mirrorEnabled = isFrontCamera && localMirrorType !== MirrorType.Disable;

  const { host, zIndex } = useOverlay({
    lane: 'dialog',
    open,
    closeOnOutside: false,
    onClose: () => {
      if (page) {
        goBack();
        return;
      }
      onClose?.();
    },
  }, [rootRef]);

  function currentValue(key: PickKey): PickValue | undefined {
    if (key === 'resolution') {
      return localVideoQuality;
    }
    if (key === 'language') {
      return language as Language;
    }
    return uiConfig.theme;
  }

  function pageTitle(key: SettingsPage) {
    return t(key === 'qualityMonitor' ? 'Settings.TabQualityMonitor' : PICKS[key].titleKey);
  }

  function currentLabel(key: SettingsPage): string {
    if (key === 'qualityMonitor') return t((network.status ?? STABLE_NETWORK_STATUS).label);
    const hit = PICKS[key].options.find(option => option.value === currentValue(key));
    return hit ? t(hit.labelKey) : '';
  }

  function openPage(key: SettingsPage) {
    clearTimeout(backTimerRef.current);
    setRenderedPage(key);
    setPage(key);
  }

  function goBack() {
    clearTimeout(backTimerRef.current);
    setPage(null);
  }

  async function selectOption(key: PickKey, value: PickValue) {
    if (value !== currentValue(key)) {
      if (key === 'resolution') {
        try {
          await updateVideoQuality({ quality: value as VideoQuality });
        } catch {
          TUIToast.error(t('Settings.ResolutionFailed'));
          return;
        }
      } else if (key === 'language') {
        i18n.changeLanguage(value as Language);
      } else {
        setUIConfig({ theme: value as ThemeName });
      }
    }
    clearTimeout(backTimerRef.current);
    backTimerRef.current = window.setTimeout(() => setPage(current => current === key ? null : current), AUTO_BACK_DELAY);
  }

  async function toggleMirror(enabled: boolean) {
    try {
      await switchMirror({ mirror: enabled ? MirrorType.Auto : MirrorType.Disable });
    } catch {
      TUIToast.error(t('Settings.MirrorFailed'));
    }
  }

  useEffect(() => {
    clearTimeout(backTimerRef.current);
    setPage(null);
    setRenderedPage(null);
  }, [open]);

  useEffect(() => () => {
    clearTimeout(backTimerRef.current);
  }, []);

  if (!host) {
    return null;
  }

  return createPortal(
    <div
      ref={rootRef}
      className={[
        'settings-dialog-mobile',
        open ? 'is-open' : '',
        page ? 'is-sub' : '',
      ].filter(Boolean).join(' ')}
      style={{ zIndex }}
      role="dialog"
      aria-modal="true"
      aria-label={t('Settings.Title')}
      aria-hidden={open ? undefined : 'true'}
    >
      <section
        className="settings-dialog-mobile-page settings-dialog-mobile-root"
        aria-hidden={page ? 'true' : undefined}
      >
        <header className="settings-dialog-mobile-nav">
          <div
            className="settings-dialog-mobile-back"
            role="button"
            tabIndex={0}
            aria-label={t('Settings.Back')}
            onClick={() => onClose?.()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                onClose?.();
              }
            }}
          >
            <IconChevronRightMobile className="settings-dialog-mobile-back-icon" size={22} />
          </div>
          <h2 className="settings-dialog-mobile-title">
            {t('Settings.Title')}
          </h2>
        </header>

        <div className="settings-dialog-mobile-body">
          <h3 className="settings-dialog-mobile-group">
            {t('Settings.TabVideo')}
          </h3>
          <div className="settings-dialog-mobile-section">
            <div className={['settings-dialog-mobile-row', !isFrontCamera ? 'is-disabled' : ''].filter(Boolean).join(' ')}>
              <div className="settings-dialog-mobile-text">
                <span className="settings-dialog-mobile-label">{t('Settings.Mirror')}</span>
                <span className="settings-dialog-mobile-desc">{t('Settings.MirrorDesc')}</span>
              </div>
              <TUISwitch
                size="h5"
                modelValue={mirrorEnabled}
                disabled={!isFrontCamera}
                aria-label={t('Settings.Mirror')}
                onChange={toggleMirror}
              />
            </div>
            <div
              className="settings-dialog-mobile-row is-pickable"
              role="button"
              tabIndex={0}
              onClick={() => openPage('resolution')}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  openPage('resolution');
                }
              }}
            >
              <span className="settings-dialog-mobile-label">{t('Settings.Resolution')}</span>
              <span className="settings-dialog-mobile-value">{currentLabel('resolution')}</span>
              <IconChevronRightMobile className="settings-dialog-mobile-arrow" size={16} />
            </div>
          </div>

          <h3 className="settings-dialog-mobile-group">
            {t('Settings.TabGeneral')}
          </h3>
          <div className="settings-dialog-mobile-section">
            {generalPages.map(key => (
              <div
                key={key}
                className="settings-dialog-mobile-row is-pickable"
                role="button"
                tabIndex={0}
                onClick={() => openPage(key)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openPage(key);
                  }
                }}
              >
                <span className="settings-dialog-mobile-label">{pageTitle(key)}</span>
                <span className="settings-dialog-mobile-value">{currentLabel(key)}</span>
                <IconChevronRightMobile className="settings-dialog-mobile-arrow" size={16} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        className="settings-dialog-mobile-page settings-dialog-mobile-sub"
        aria-hidden={page ? undefined : 'true'}
      >
        <header className="settings-dialog-mobile-nav">
          <div
            className="settings-dialog-mobile-back"
            role="button"
            tabIndex={0}
            aria-label={t('Settings.Back')}
            onClick={goBack}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                goBack();
              }
            }}
          >
            <IconChevronRightMobile className="settings-dialog-mobile-back-icon" size={22} />
          </div>
          <h2 className="settings-dialog-mobile-title">
            {renderedPage ? pageTitle(renderedPage) : ''}
          </h2>
        </header>

        <div key={renderedPage} className="settings-dialog-mobile-body">
          {open && page === 'qualityMonitor' && QualityMonitor && <QualityMonitor />}
          {renderedPage && renderedPage !== 'qualityMonitor' && (
            <div className="settings-dialog-mobile-section" role="radiogroup">
              {PICKS[renderedPage].options.map(option => (
                <div
                  key={String(option.value)}
                  className="settings-dialog-mobile-row is-pickable"
                  role="radio"
                  tabIndex={0}
                  aria-checked={option.value === currentValue(renderedPage)}
                  onClick={() => selectOption(renderedPage, option.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      selectOption(renderedPage, option.value);
                    }
                  }}
                >
                  <span className="settings-dialog-mobile-label">{t(option.labelKey)}</span>
                  {option.value === currentValue(renderedPage) && (
                    <IconCheck
                      className="settings-dialog-mobile-check"
                      size={20}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>,
    host,
  );
}

export default SettingsDialogMobile;
