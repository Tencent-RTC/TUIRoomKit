import { useEffect, useRef, useState } from 'react';
import TUIRoomEngine from '@tencentcloud/tuiroom-engine-js';
import { useLoginState } from 'tuikit-atomicx-react/room';
import { DeviceError, DeviceType, useDeviceState } from 'tuikit-atomicx-react/room';
import {
  IconAlertCircle,
  IconCam,
  IconCamOff,
  IconChevronUp,
  IconImage,
  IconMicOff,
  TUIAvatar,
  TUILoading,
  TUIPopover,
  useI18n,
} from '../../../../base';
import AudioDeviceMenu from '../../../../features/Device/AudioDeviceMenu/index';
import MicLevelIcon from '../../../../features/Device/MicButton/MicLevelIcon';
import SettingsDialogPC from '../../../../features/Setting/SettingsDialogPC/SettingsDialogPC';
import VideoDeviceMenu from '../../../../features/Device/VideoDeviceMenu/index';
import { checkInsecureContext, useDeviceFault } from '../../../../features/Device/useDeviceFault';
import type { SettingsTab } from '../../../../features/Setting/SettingsDialogPC/SettingsDialogPC';
import './LocalPreview.scss';

const MIC_TEST_INTERVAL = 200;

export interface LocalPreviewProps {
  onBannerChange?: (key: string | undefined) => void;
}

export function LocalPreview(props: LocalPreviewProps) {
  const { onBannerChange } = props;
  const { t } = useI18n();
  const { loginUserInfo } = useLoginState();
  const userName = loginUserInfo?.userName || loginUserInfo?.userId || '';
  const avatarUrl = loginUserInfo?.avatarUrl || '';
  const [micMenuOpen, setMicMenuOpen] = useState(false);
  const [camMenuOpen, setCamMenuOpen] = useState(false);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const cameraOnBeforeSettingsRef = useRef(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('videoEffect');
  const {
    isCameraTesting,
    isCameraTestLoading,
    isMicrophoneTesting,
    cameraLastError,
    microphoneLastError,
    startCameraTest,
    stopCameraTest,
    startMicrophoneTest,
    stopMicrophoneTest,
  } = useDeviceState();
  const {
    errorTitle,
    errorDesc,
    cameraFault,
    microphoneFault,
    handleDeviceError,
    clearDeviceFault,
  } = useDeviceFault();
  const hasCameraError = cameraLastError !== DeviceError.NoError || !!cameraFault;
  const hasMicrophoneError = microphoneLastError !== DeviceError.NoError || !!microphoneFault;

  async function startCameraPreview() {
    try {
      await Promise.resolve();
      if (!previewRef.current) {
        return;
      }
      await startCameraTest({ view: previewRef.current });
      clearDeviceFault(DeviceType.Camera);
    } catch (error) {
      await handleDeviceError(DeviceType.Camera, error);
    }
  }

  async function startMicrophonePreview() {
    try {
      await startMicrophoneTest({ interval: MIC_TEST_INTERVAL });
      clearDeviceFault(DeviceType.Microphone);
    } catch (error) {
      await handleDeviceError(DeviceType.Microphone, error);
    }
  }

  function toggleCamera() {
    if (isCameraTestLoading) {
      return;
    }
    if (isCameraTesting) {
      stopCameraTest().catch(() => {});
    } else {
      startCameraPreview().catch(() => {});
    }
  }

  function toggleMicrophone() {
    if (isMicrophoneTesting) {
      stopMicrophoneTest().catch(() => {});
    } else {
      startMicrophonePreview().catch(() => {});
    }
  }

  function openSettings(tab: SettingsTab = 'videoEffect') {
    // Snapshot at open time: at close-handler time the panel's own test stream
    // is still running, so isCameraTesting there cannot tell this fact apart.
    cameraOnBeforeSettingsRef.current = isCameraTesting;
    setSettingsTab(tab);
    setSettingsOpen(true);
  }

  function handleSettingsClose() {
    setSettingsOpen(false);
    // Respect the camera state the user had before opening the panel: a camera
    // that was off started the panel's own test stream and stops with it.
    if (!cameraOnBeforeSettingsRef.current) {
      return;
    }
    // The effect panel borrowed the shared camera test's render view; the
    // stream is still ours, take the view back.
    startCameraPreview().catch(() => {});
  }

  useEffect(() => {
    onBannerChange?.(checkInsecureContext() ? 'Device.Fault.InsecureBanner' : undefined);
    TUIRoomEngine.once('ready', () => {
      startCameraPreview().catch(() => {});
      startMicrophonePreview().catch(() => {});
    });
    return () => {
      stopCameraTest().catch(() => {});
      stopMicrophoneTest().catch(() => {});
    };
  }, []);

  function leaveForSetting(tab: SettingsTab) {
    setCamMenuOpen(false);
    openSettings(tab);
  }

  return (
    <div className={['local-preview', hasCameraError ? 'has-fault-overlay' : ''].filter(Boolean).join(' ')}>
      <div
        className="video-preview"
        aria-label={t('Preconference.PreviewCameraArea')}
      >
        <div
          ref={previewRef}
          className="video-preview-view"
        />
        {!isCameraTesting && !isCameraTestLoading && !hasCameraError && (
          <div className="video-placeholder">
            <div className="avatar-frame">
              <TUIAvatar
                className="preview-avatar"
                size={96}
                src={avatarUrl}
                alt={userName || t('Preconference.AvatarFallback')}
              />
            </div>
            <div className="video-off-info">
              <strong className="video-off-name">
                {userName || t('Preconference.PreviewFallbackName')}
              </strong>
              <span className="video-off-hint">
                <IconCamOff size={11} />
                {t('Preconference.CameraOff')}
              </span>
            </div>
          </div>
        )}
        {isCameraTestLoading && (
          <div className="video-preview-loading">
            <TUILoading spinning />
          </div>
        )}
        {hasCameraError && (
          <div className="preview-fault-overlay">
            <div className="preview-fault-overlay-icon">
              <IconAlertCircle size={20} />
            </div>
            <div className="preview-fault-overlay-title">
              {errorTitle}
            </div>
            <div className="preview-fault-overlay-desc">
              {errorDesc}
            </div>
          </div>
        )}
        <div className="name-tag">
          {userName || t('Preconference.PreviewFallbackName')}
        </div>
        <button
          className="video-fx-hint"
          type="button"
          onClick={() => openSettings('videoEffect')}
        >
          <IconImage size={12} />
          <span>{t('Settings.TabVideoEffect')}</span>
        </button>
      </div>

      <div className="media-controls">
        <div
          className={[
            'media-btn',
            !isMicrophoneTesting ? 'is-off' : '',
          ].filter(Boolean).join(' ')}
        >
          <button
            className="media-btn-icon"
            type="button"
            aria-label={isMicrophoneTesting ? t('Device.MicClose') : t('Device.MicOpen')}
            onClick={toggleMicrophone}
          >
            <span className="media-btn-icon-wrap">
              {isMicrophoneTesting ? <MicLevelIcon size={20} /> : <IconMicOff size={20} />}
              {hasMicrophoneError && <span className="media-btn-badge" aria-hidden="true">!</span>}
            </span>
          </button>
          <i className="media-btn-divider" />
          <TUIPopover
            open={micMenuOpen}
            onUpdateOpen={setMicMenuOpen}
            placement="top"
            offset={8}
            padded={false}
            contentSlot={<AudioDeviceMenu />}
          >
            <button
              className={['media-btn-caret', micMenuOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
              type="button"
              aria-label={t('Device.MicSettings')}
              aria-expanded={micMenuOpen}
            >
              <IconChevronUp size={12} />
            </button>
          </TUIPopover>
        </div>

        <div
          className={[
            'media-btn',
            !isCameraTesting ? 'is-off' : '',
          ].filter(Boolean).join(' ')}
        >
          <button
            className="media-btn-icon"
            type="button"
            aria-label={isCameraTesting ? t('Device.CamClose') : t('Device.CamOpen')}
            disabled={isCameraTestLoading}
            onClick={toggleCamera}
          >
            <span className="media-btn-icon-wrap">
              {isCameraTesting ? <IconCam size={20} /> : <IconCamOff size={20} />}
              {hasCameraError && <span className="media-btn-badge" aria-hidden="true">!</span>}
            </span>
          </button>
          <i className="media-btn-divider" />
          <TUIPopover
            open={camMenuOpen}
            onUpdateOpen={setCamMenuOpen}
            placement="top"
            offset={8}
            padded={false}
            contentSlot={<VideoDeviceMenu onOpenSetting={leaveForSetting} />}
          >
            <button
              className={['media-btn-caret', camMenuOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
              type="button"
              aria-label={t('Device.VideoSettings')}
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
        onClose={handleSettingsClose}
      />
    </div>
  );
}

export default LocalPreview;
