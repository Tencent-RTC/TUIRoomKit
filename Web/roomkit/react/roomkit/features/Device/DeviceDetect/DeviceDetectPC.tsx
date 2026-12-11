import { useRef, useState } from 'react';
import { useDeviceState, useRoomState } from 'tuikit-atomicx-react/room';
import { IconChevron, IconClock, IconInfo, useI18n } from '../../../base';
import DeviceDetectPreview from './DeviceDetectPreview';
import type { DeviceDetectPreviewHandle } from './DeviceDetectPreview';
import DeviceDetectCards from './DeviceDetectCards';
import { useTimeCountDown } from './useTimeCountDown';
import VirtualBackgroundSettings from '../../VideoEffect/VirtualBackgroundSettings/VirtualBackgroundSettings';
import BeautySettings from '../../VideoEffect/BeautySettings/BeautySettings';
import './DeviceDetectPC.scss';

const TABS = [
  { value: 'device', label: 'Preclass.DeviceCheckTab' },
  { value: 'background', label: 'Preclass.Background' },
  { value: 'beauty', label: 'Beauty.Title' },
] as const;

type EffectTab = (typeof TABS)[number]['value'];

export interface DeviceDetectPCProps {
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
 * A plain in-place overlay, not TUIDialog: hosts embed this page inside their
 * own tree (iframe included), so nothing may teleport to document.body.
 */
export default function DeviceDetectPC({ isStudent, isEntering, scheduledStartTime, onBack, onConfirm }: DeviceDetectPCProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<EffectTab>('device');
  const previewRef = useRef<DeviceDetectPreviewHandle | null>(null);
  const { isCameraTesting } = useDeviceState();
  const { currentRoom } = useRoomState();
  const { countdown, tagKey } = useTimeCountDown(() => scheduledStartTime ?? currentRoom?.scheduledStartTime);

  function toggleCamera(enabled: boolean) {
    if (enabled) previewRef.current?.start();
    else previewRef.current?.stop();
  }

  return (
    <div className="device-detect-pc" role="dialog" aria-modal="true" aria-label={t('Preclass.DeviceCheck')}>
      <div className="device-detect-pc-panel">
        <header className="device-detect-pc-header">
          <div className="device-detect-heading">
            <div className="device-detect-title-row">
              <button
                type="button"
                className="device-detect-back"
                aria-label={t('Preclass.Back')}
                onClick={onBack}
              >
                <IconChevron className="device-detect-back-icon" size={18} />
              </button>
              <h3 className="device-detect-title">{t('Preclass.DeviceCheck')}</h3>
            </div>
            <p className="device-detect-tip">{t('Preclass.DeviceCheckTip')}</p>
          </div>
          {countdown && (
            <span className={`device-detect-countdown ${countdown.overdue ? 'is-overdue' : ''}`}>
              <IconClock className="device-detect-countdown-icon" size={16} />
              <span>{t(countdown.label)}</span>
              <b>{countdown.time}</b>
            </span>
          )}
        </header>

        <div className="device-detect-pc-body">
          <div className="device-detect-row">
            <DeviceDetectPreview ref={previewRef} className="device-detect-pc-preview" tag={t(tagKey)} />
            <div className="device-detect-pc-side">
              <div className="device-detect-tabs" role="tablist">
                {TABS.map(item => (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    className={`device-detect-tab ${tab === item.value ? 'is-active' : ''}`}
                    aria-selected={tab === item.value}
                    onClick={() => setTab(item.value)}
                  >
                    {t(item.label)}
                  </button>
                ))}
              </div>

              <div className="device-detect-stage">
                <DeviceDetectCards
                  className={`device-detect-sizer ${tab === 'device' ? '' : 'is-hidden'}`}
                  onToggleCamera={toggleCamera}
                />
                <VirtualBackgroundSettings
                  className="device-detect-effect"
                  compact
                  previewReady={isCameraTesting}
                  style={{ display: tab === 'background' ? undefined : 'none' }}
                />
                <BeautySettings
                  className="device-detect-effect"
                  compact
                  previewReady={isCameraTesting}
                  style={{ display: tab === 'beauty' ? undefined : 'none' }}
                />
              </div>
            </div>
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
    </div>
  );
}
