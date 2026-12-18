/**
 * Runtime loader shim for trtc-electron-sdk.
 *
 * The SDK is a native .node addon and cannot go through the bundler. With
 * nodeIntegration enabled, static imports are redirected to a runtime Node
 * require. Every named import declared by tuikit-atomicx-react-electron's
 * electron-host.ts must be re-exported here, or rollup reports a missing export.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const requireNative = (globalThis as any).require as (id: string) => any;
const sdk = requireNative('trtc-electron-sdk');

export default sdk.default ?? sdk;

export const TRTCDeviceInfo = sdk.TRTCDeviceInfo;
export const TRTCAudioQuality = sdk.TRTCAudioQuality;
export const TRTCScreenCaptureSourceInfo = sdk.TRTCScreenCaptureSourceInfo;
export const Rect = sdk.Rect;
export const TRTCScreenCaptureSourceType = sdk.TRTCScreenCaptureSourceType;
export const TRTCVideoEncParam = sdk.TRTCVideoEncParam;
export const TRTCVideoResolution = sdk.TRTCVideoResolution;
export const TRTCVideoResolutionMode = sdk.TRTCVideoResolutionMode;
export const TRTCVideoQosPreference = sdk.TRTCVideoQosPreference;
export const TRTCBeautyStyle = sdk.TRTCBeautyStyle;
export const TRTCVideoStreamType = sdk.TRTCVideoStreamType;
export const TRTCVolumeInfo = sdk.TRTCVolumeInfo;
export const TRTCDeviceType = sdk.TRTCDeviceType;
export const TRTCDeviceState = sdk.TRTCDeviceState;
export const TRTCQualityInfo = sdk.TRTCQualityInfo;
export const TRTCStatistics = sdk.TRTCStatistics;
export const TRTCVideoFillMode = sdk.TRTCVideoFillMode;
export const TRTCAppScene = sdk.TRTCAppScene;
export const TRTCRoleType = sdk.TRTCRoleType;
export const TRTCParams = sdk.TRTCParams;
export const TRTCQuality = sdk.TRTCQuality;
export const TRTCScreenCaptureProperty = sdk.TRTCScreenCaptureProperty;
