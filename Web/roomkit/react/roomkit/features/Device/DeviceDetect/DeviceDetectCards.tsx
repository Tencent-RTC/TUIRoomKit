import { useEffect } from 'react';
import { useDeviceState } from 'tuikit-atomicx-react/room';
import { IconCam, IconMic, IconPlay, IconSpeaker, TUIOption, TUISelect, TUISwitch, TUIToast, useI18n } from '../../../base';
import { DEVICE_LEVEL_BAR_COUNT, MIC_TEST_INTERVAL, SPEAKER_TEST_URL } from './useDeviceDetect';
import './DeviceDetectCards.scss';

export interface DeviceDetectCardsProps {
  /** The camera stream belongs to the preview; the switch only reports the flip. */
  onToggleCamera: (enabled: boolean) => void;
  /** The H5 landscape squeezes the cards. */
  compact?: boolean;
  /** Phone precheck keeps the switches and the speaker test, with no device lists. */
  mobilePrecheck?: boolean;
  className?: string;
}

export default function DeviceDetectCards({ onToggleCamera, compact, mobilePrecheck, className }: DeviceDetectCardsProps) {
  const { t } = useI18n();
  const {
    cameraList,
    currentCamera,
    getCameraList,
    setCurrentCamera,
    isCameraTesting,
    isMicrophoneTesting,
    testingMicVolume,
    microphoneList,
    currentMicrophone,
    getMicrophoneList,
    setCurrentMicrophone,
    startMicrophoneTest,
    stopMicrophoneTest,
    isSpeakerTesting,
    speakerList,
    currentSpeaker,
    getSpeakerList,
    setCurrentSpeaker,
    startSpeakerTest,
    stopSpeakerTest,
  } = useDeviceState();

  /** Only a full bar's worth of volume lights up; ambient noise stays grey. */
  const activeBarCount = Math.floor(
    (Math.min(100, Math.max(0, testingMicVolume)) / 100) * DEVICE_LEVEL_BAR_COUNT,
  );

  function toggleMicrophone(enabled: boolean) {
    if (enabled) {
      startMicrophoneTest({ interval: MIC_TEST_INTERVAL }).catch(() => {});
      return;
    }
    stopMicrophoneTest().catch(() => {});
  }

  async function selectCamera(deviceId: string | number | null) {
    if (typeof deviceId !== 'string') return;
    try {
      await setCurrentCamera({ deviceId });
    } catch {
      TUIToast.error(t('Settings.CameraFailed'));
    }
  }

  async function selectMicrophone(deviceId: string | number | null) {
    if (typeof deviceId !== 'string') return;
    try {
      await setCurrentMicrophone({ deviceId });
    } catch {
      TUIToast.error(t('Settings.MicrophoneFailed'));
    }
  }

  async function selectSpeaker(deviceId: string | number | null) {
    if (typeof deviceId !== 'string') return;
    try {
      await setCurrentSpeaker({ deviceId });
    } catch {
      TUIToast.error(t('Settings.SpeakerFailed'));
    }
  }

  async function toggleSpeakerTest() {
    try {
      if (isSpeakerTesting) {
        await stopSpeakerTest();
        return;
      }
      await startSpeakerTest({ filePath: SPEAKER_TEST_URL });
    } catch {
      TUIToast.error(t('Settings.SpeakerTestFailed'));
    }
  }

  useEffect(() => {
    if (!mobilePrecheck) {
      Promise.allSettled([getCameraList(), getMicrophoneList(), getSpeakerList()]);
    }
    // The meter runs by default, matching the design's checked switches.
    startMicrophoneTest({ interval: MIC_TEST_INTERVAL }).catch(() => {});
    return () => {
      if (isMicrophoneTesting) stopMicrophoneTest().catch(() => {});
      if (isSpeakerTesting) stopSpeakerTest().catch(() => {});
    };
  // Mount owns the meter lifecycle; device actions are stable state calls.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`device-detect-list ${compact ? 'is-compact' : ''} ${className ?? ''}`.trim()}>
      <section className="device-detect-item">
        <header className="device-detect-head">
          <span className="device-detect-ico"><IconCam size={16} /></span>
          <b>{t('Settings.Camera')}</b>
          <TUISwitch modelValue={isCameraTesting} onChange={onToggleCamera} aria-label={t('Settings.Camera')} />
        </header>
        {!mobilePrecheck && (
          <TUISelect
            modelValue={currentCamera?.deviceId ?? null}
            size="lg"
            placeholder={t('Settings.CameraEmpty')}
            disabled={!cameraList.length}
            emptyText={t('Settings.CameraEmpty')}
            onChange={selectCamera}
          >
            {cameraList.map(device => <TUIOption key={device.deviceId} value={device.deviceId} label={device.deviceName} />)}
          </TUISelect>
        )}
      </section>

      <section className="device-detect-item">
        <header className="device-detect-head">
          <span className="device-detect-ico"><IconMic size={16} /></span>
          <b>{t('Settings.Microphone')}</b>
          <TUISwitch modelValue={isMicrophoneTesting} onChange={toggleMicrophone} aria-label={t('Settings.Microphone')} />
        </header>
        {!mobilePrecheck && (
          <TUISelect
            modelValue={currentMicrophone?.deviceId ?? null}
            size="lg"
            placeholder={t('Settings.MicrophoneEmpty')}
            disabled={!microphoneList.length}
            emptyText={t('Settings.MicrophoneEmpty')}
            onChange={selectMicrophone}
          >
            {microphoneList.map(device => <TUIOption key={device.deviceId} value={device.deviceId} label={device.deviceName} />)}
          </TUISelect>
        )}
        <div className="device-detect-level" aria-label={t('Settings.MicLevelMeter')}>
          {Array.from({ length: DEVICE_LEVEL_BAR_COUNT }, (_, index) => (
            <span key={index} className={index < activeBarCount ? 'is-on' : ''} />
          ))}
        </div>
      </section>

      <section className="device-detect-item">
        <header className="device-detect-head">
          <span className="device-detect-ico"><IconSpeaker size={16} /></span>
          <b>{t('Settings.Speaker')}</b>
          <button type="button" className="device-detect-test" onClick={toggleSpeakerTest}>
            <IconPlay size={12} />
            <span>{t(isSpeakerTesting ? 'Settings.SpeakerTestStop' : 'Settings.SpeakerTestStart')}</span>
          </button>
        </header>
        {!mobilePrecheck && (
          <TUISelect
            modelValue={currentSpeaker?.deviceId ?? null}
            size="lg"
            placeholder={t('Settings.SpeakerEmpty')}
            disabled={!speakerList.length}
            emptyText={t('Settings.SpeakerEmpty')}
            onChange={selectSpeaker}
          >
            {speakerList.map(device => <TUIOption key={device.deviceId} value={device.deviceId} label={device.deviceName} />)}
          </TUISelect>
        )}
      </section>
    </div>
  );
}
