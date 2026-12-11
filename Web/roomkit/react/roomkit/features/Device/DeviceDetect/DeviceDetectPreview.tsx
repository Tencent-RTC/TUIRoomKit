import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import type { ReactNode } from 'react';
import TUIRoomEngine from '@tencentcloud/tuiroom-engine-js';
import { DeviceError, DeviceType, useDeviceState, useLoginState } from 'tuikit-atomicx-react/room';
import { IconAlertCircle, TUILoading, useI18n } from '../../../base';
import { checkInsecureContext, useDeviceFault } from '../useDeviceFault';
import './DeviceDetectPreview.scss';

export interface DeviceDetectPreviewProps {
  /** Class-state pill on the preview, e.g. "not started · visible only to you". */
  tag?: string;
  /** Floating overlays (the countdown) sit above the stream, under the tag. */
  children?: ReactNode;
  className?: string;
}

/** The camera test stream's start/stop handles; the cards' switch drives them. */
export interface DeviceDetectPreviewHandle {
  start: () => void;
  stop: () => void;
}

/** forwardRef keeps the handle working on the React 18 peer range too. */
const DeviceDetectPreview = forwardRef<DeviceDetectPreviewHandle, DeviceDetectPreviewProps>(({ tag, children, className }, ref) => {
  const { t } = useI18n();
  const { loginUserInfo } = useLoginState();
  const displayName = loginUserInfo?.userName || loginUserInfo?.userId || '';
  const initial = Array.from(displayName)[0]?.toUpperCase() ?? '';
  const viewRef = useRef<HTMLDivElement | null>(null);
  const testingRef = useRef(false);
  const {
    isCameraTesting,
    isCameraTestLoading,
    cameraLastError,
    startCameraTest,
    stopCameraTest,
  } = useDeviceState();
  const {
    errorTitle,
    errorDesc,
    cameraFault,
    handleDeviceError,
    clearDeviceFault,
  } = useDeviceFault();

  const hasCameraError = cameraLastError !== DeviceError.NoError || !!cameraFault;
  testingRef.current = isCameraTesting;

  async function start() {
    try {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      if (!viewRef.current) return;
      await startCameraTest({ view: viewRef.current });
      clearDeviceFault(DeviceType.Camera);
    } catch (error) {
      await handleDeviceError(DeviceType.Camera, error);
    }
  }

  function stop() {
    stopCameraTest().catch(() => {});
  }

  useImperativeHandle(ref, () => ({ start, stop }));

  useEffect(() => {
    checkInsecureContext();
    const startOnce = () => start().catch(() => {});
    TUIRoomEngine.once('ready', startOnce);
    return () => {
      // Skip when confirm already stopped the test and is about to publish.
      if (testingRef.current) {
        stopCameraTest().catch(() => {});
      }
    };
  // The camera helpers are stable state actions; the mount run owns the stream.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`device-detect-preview ${isCameraTesting ? 'is-on' : ''} ${className ?? ''}`.trim()}>
      <div ref={viewRef} className="device-detect-preview-view" />
      {isCameraTestLoading && (
        <div className="device-detect-preview-loading">
          <TUILoading spinning />
        </div>
      )}
      {!isCameraTestLoading && hasCameraError && (
        <div className="device-detect-preview-fault">
          <div className="device-detect-preview-fault-icon">
            <IconAlertCircle size={20} />
          </div>
          <div className="device-detect-preview-fault-title">{errorTitle}</div>
          <div className="device-detect-preview-fault-desc">{errorDesc}</div>
        </div>
      )}
      {!isCameraTestLoading && !hasCameraError && !isCameraTesting && (
        <div className="device-detect-preview-off">
          <span className="device-detect-preview-avatar" aria-hidden="true">{initial}</span>
          <b>{displayName || t('Preconference.PreviewFallbackName')}</b>
        </div>
      )}
      {children}
      {tag && (
        <span className="device-detect-preview-tag">
          <i aria-hidden="true" />
          <span>{tag}</span>
        </span>
      )}
    </div>
  );
});

DeviceDetectPreview.displayName = 'DeviceDetectPreview';

export default DeviceDetectPreview;
