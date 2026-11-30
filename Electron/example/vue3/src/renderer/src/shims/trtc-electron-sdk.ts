/**
 * trtc-electron-sdk 运行时加载垫片。
 *
 * trtc-electron-sdk 是原生 .node 模块，不能进 bundler；渲染进程开启
 * nodeIntegration 后，这里把打包图中的静态 import 重定向为运行时
 * Node require。引擎包（tuikit-atomicx-vue3-electron）声明的
 * 全部具名导入必须在此一一转出，否则 rollup 会因缺失导出名报错。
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
