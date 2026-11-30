import { useEffect, useRef, useState } from 'react';
import {
  AudioDeviceMenu,
  IconCam,
  IconCamOff,
  IconChevronUp,
  IconMicOff,
  MicLevelIcon,
  SettingsDialogPC,
  TUIAvatar,
  TUIPopover,
  VideoDeviceMenu,
  useDeviceFault,
  useI18n,
} from '@tencentcloud/roomkit-electron-react';
import type { SettingsTab } from '@tencentcloud/roomkit-electron-react';
import { DeviceType, useDeviceStore } from 'tuikit-atomicx-react-electron';
import './PrejoinLocalPreview.scss';

const MIC_TEST_INTERVAL = 200;
const PREVIEW_VIEW_ID = 'prejoin-camera-preview';

export interface PrejoinLocalPreviewProps {
  userName: string;
}

/** The preview doubles as the media intent for the meeting that follows. */
export function PrejoinLocalPreview({ userName }: PrejoinLocalPreviewProps) {
  const { t } = useI18n();
  const { handleDeviceError } = useDeviceFault();
  const {
    deviceState,
    startCameraTest,
    stopCameraTest,
    startMicrophoneTest,
    stopMicrophoneTest,
  } = useDeviceStore();
  const { isCameraTesting, isMicrophoneTesting } = deviceState;
  const [isCameraTestLoading, setIsCameraTestLoading] = useState(false);
  const [micMenuOpen, setMicMenuOpen] = useState(false);
  const [camMenuOpen, setCamMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('audio');

  // The mount effect must not depend on freshly returned closures.
  const actionsRef = useRef({ startCameraTest, stopCameraTest, startMicrophoneTest, stopMicrophoneTest });
  actionsRef.current = { startCameraTest, stopCameraTest, startMicrophoneTest, stopMicrophoneTest };

  async function startCameraPreview() {
    setIsCameraTestLoading(true);
    try {
      await actionsRef.current.startCameraTest(PREVIEW_VIEW_ID);
    } catch (error) {
      void handleDeviceError(DeviceType.CAMERA, error);
    } finally {
      setIsCameraTestLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      // Let the native view container reach the DOM before binding the camera;
      // the cancelled flag keeps a rapid remount from starting device tests
      // after its cleanup has already stopped them.
      await Promise.resolve();
      if (cancelled || !document.getElementById(PREVIEW_VIEW_ID)) {
        return;
      }
      void actionsRef.current.startMicrophoneTest(MIC_TEST_INTERVAL).catch((error: unknown) => {
        void handleDeviceError(DeviceType.MICROPHONE, error);
      });
      await startCameraPreview();
    })();
    return () => {
      cancelled = true;
      void actionsRef.current.stopCameraTest().catch(() => {});
      void actionsRef.current.stopMicrophoneTest().catch(() => {});
    };
  }, []);

  function toggleCamera() {
    if (isCameraTestLoading) {
      return;
    }
    if (isCameraTesting) {
      void stopCameraTest().catch(() => {});
    } else {
      void startCameraPreview();
    }
  }

  function toggleMicrophone() {
    if (isMicrophoneTesting) {
      void stopMicrophoneTest().catch(() => {});
    } else {
      void startMicrophoneTest(MIC_TEST_INTERVAL).catch((error: unknown) => {
        void handleDeviceError(DeviceType.MICROPHONE, error);
      });
    }
  }

  function openSettings(tab: SettingsTab) {
    setCamMenuOpen(false);
    // Video effects are disabled on Electron; route that request to video settings.
    setSettingsTab(tab === 'videoEffect' ? 'video' : tab);
    setSettingsOpen(true);
  }

  return (
    <div className="prejoin">
      <div className="prejoin-video" aria-label="prejoin-preview">
        <div id={PREVIEW_VIEW_ID} className="prejoin-video-view" />
        {!isCameraTesting && !isCameraTestLoading && (
          <div className="prejoin-placeholder">
            <TUIAvatar size={96} alt={userName || t('Preconference.PreviewFallbackName')} />
            <div className="prejoin-off-info">
              <strong>{userName || t('Preconference.PreviewFallbackName')}</strong>
              <span className="prejoin-off-hint">
                <IconCamOff size={11} /> {t('Preconference.CameraOff')}
              </span>
            </div>
          </div>
        )}
        {isCameraTestLoading && (
          <div className="prejoin-loading-mask">
            <div className="prejoin-loading" />
          </div>
        )}
        <div className="prejoin-name-tag">{userName || t('Preconference.PreviewFallbackName')}</div>
      </div>

      <div className="prejoin-controls">
        <div className="prejoin-control" data-menu-open={micMenuOpen ? '1' : undefined}>
          <button
            type="button"
            className="prejoin-main-button"
            aria-label="prejoin-microphone"
            onClick={toggleMicrophone}
          >
            {isMicrophoneTesting ? <MicLevelIcon size={20} /> : <IconMicOff size={20} />}
          </button>
          <span className="prejoin-control-divider" />
          <TUIPopover
            open={micMenuOpen}
            onUpdateOpen={setMicMenuOpen}
            placement="top"
            offset={8}
            padded={false}
            contentSlot={<AudioDeviceMenu />}
          >
            <button
              type="button"
              className="prejoin-caret"
              aria-label="prejoin-microphone-settings"
              aria-expanded={micMenuOpen}
            >
              <IconChevronUp size={12} />
            </button>
          </TUIPopover>
        </div>
        <div className="prejoin-control" data-menu-open={camMenuOpen ? '1' : undefined}>
          <button
            type="button"
            className="prejoin-main-button"
            aria-label="prejoin-camera"
            disabled={isCameraTestLoading}
            onClick={toggleCamera}
          >
            {isCameraTesting ? <IconCam size={20} /> : <IconCamOff size={20} />}
          </button>
          <span className="prejoin-control-divider" />
          <TUIPopover
            open={camMenuOpen}
            onUpdateOpen={setCamMenuOpen}
            placement="top"
            offset={8}
            padded={false}
            contentSlot={<VideoDeviceMenu onOpenSetting={openSettings} />}
          >
            <button
              type="button"
              className="prejoin-caret"
              aria-label="prejoin-camera-settings"
              aria-expanded={camMenuOpen}
            >
              <IconChevronUp size={12} />
            </button>
          </TUIPopover>
        </div>
      </div>

      <SettingsDialogPC
        open={settingsOpen}
        activeTab={settingsTab}
        onSelect={setSettingsTab}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}

export default PrejoinLocalPreview;
