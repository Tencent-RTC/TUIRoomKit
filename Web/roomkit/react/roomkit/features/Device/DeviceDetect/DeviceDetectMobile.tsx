import { useRef } from 'react';
import { useRoomState } from 'tuikit-atomicx-react/room';
import { IconChevron, IconClock, IconInfo, useI18n, useOrientation } from '../../../base';
import DeviceDetectPreview from './DeviceDetectPreview';
import type { DeviceDetectPreviewHandle } from './DeviceDetectPreview';
import DeviceDetectCards from './DeviceDetectCards';
import { useTimeCountDown } from './useTimeCountDown';
import './DeviceDetectMobile.scss';

export interface DeviceDetectMobileProps {
  /** Students get their own footer hint. */
  isStudent?: boolean;
  /** The enter button locks while the join is in flight. */
  isEntering?: boolean;
  /** Class start time (epoch seconds) for the countdown. */
  scheduledStartTime?: number;
  onBack: () => void;
  onConfirm: () => void;
}

/**
 * A plain in-place fullscreen page, not TUIDialog: hosts embed this page inside
 * their own tree (iframe included), so nothing may teleport to document.body.
 */
export default function DeviceDetectMobile({
  isStudent,
  isEntering,
  scheduledStartTime,
  onBack,
  onConfirm,
}: DeviceDetectMobileProps) {
  const { t } = useI18n();
  const previewRef = useRef<DeviceDetectPreviewHandle | null>(null);
  /* useOrientation reads the page's own box, not the screen, so an embedded kit rotates with its box. */
  const rootRef = useRef<HTMLDivElement>(null);
  const { orientation } = useOrientation(rootRef);
  const isLandscape = orientation === 'landscape';
  const { currentRoom } = useRoomState();
  const { countdown, tagKey } = useTimeCountDown(() => scheduledStartTime ?? currentRoom?.scheduledStartTime);

  function toggleCamera(enabled: boolean) {
    if (enabled) previewRef.current?.start();
    else previewRef.current?.stop();
  }

  return (
    <div ref={rootRef} className="device-detect-mobile" role="dialog" aria-modal="true" aria-label={t('Preclass.DeviceCheck')}>
      <header className="device-detect-mobile-header">
        <nav className="device-detect-nav">
          <button
            type="button"
            className="device-detect-nav-back"
            aria-label={t('Preclass.Back')}
            onClick={onBack}
          >
            <IconChevron className="device-detect-nav-back-icon" size={22} />
          </button>
          <h3 className="device-detect-nav-title">{t('Preclass.DeviceCheck')}</h3>
        </nav>
        <p className="device-detect-tip">{t('Preclass.DeviceCheckTip')}</p>
      </header>

      <div className="device-detect-mobile-scroll">
        <div className="device-detect-mobile-body">
          <DeviceDetectPreview ref={previewRef} className="device-detect-mobile-preview" tag={t(tagKey)}>
            {countdown && (
              <span className={`device-detect-countdown ${countdown.overdue ? 'is-overdue' : ''}`}>
                <IconClock className="device-detect-countdown-icon" size={14} />
                <span>{t(countdown.label)}</span>
                <b>{countdown.time}</b>
              </span>
            )}
          </DeviceDetectPreview>

          <DeviceDetectCards
            onToggleCamera={toggleCamera}
            className="device-detect-mobile-cards"
            compact={isLandscape}
            mobilePrecheck
          />
        </div>
      </div>

      <footer className="device-detect-foot">
        <span className="device-detect-hint">
          <IconInfo size={16} />
          <span>{t(isStudent ? 'Preclass.DeviceCheckHintStudent' : 'Preclass.DeviceCheckHint')}</span>
        </span>
        <button type="button" className="device-detect-start" disabled={isEntering} onClick={onConfirm}>
          {t('Preclass.EnterClass')}
        </button>
      </footer>
    </div>
  );
}
