import type { ComponentType } from 'react';
import type { ParticipantViewUIComponent } from '../roomkit/types';
import type { RoomEntryState } from './session/roomEntryState';

export interface RoomKitCredentials {
  sdkAppId: number;
  userId: string;
  userSig: string;
  userName?: string;
  avatarUrl?: string;
}

export interface RoomKitContainer {
  appendTo: string | HTMLElement;
  width?: number | string;
  height?: number | string;
}

export enum RoomKitScene {
  conference = 'conference',
  education = 'education',
}

export type SceneViews = Record<RoomKitScene, ComponentType<{ roomName?: string }>>;

export interface MountOptions {
  entryState: RoomEntryState;
  container: RoomKitContainer & { appendTo: HTMLElement };
  roomId: string;
  scene: RoomKitScene;
}

export interface RoomKitCreateOptions extends RoomKitJoinOptions {
  roomName?: string;
  isAllMicrophoneDisabled?: boolean;
  isAllCameraDisabled?: boolean;
  isAllScreenShareDisabled?: boolean;
  isAllMessageDisabled?: boolean;
}

export interface RoomKitJoinOptions {
  container: RoomKitContainer;
  password?: string;
  scene?: RoomKitScene;
  autoOpenMicrophone?: boolean;
  autoOpenCamera?: boolean;
}

export interface RoomKitScheduleOptions {
  defaultRoomName?: string;
}

export enum RoomKitExitReason {
  roomLeave = 'roomLeave',
  roomDismiss = 'roomDismiss',
  kickedOut = 'kickedOut',
  kickedOffline = 'kickedOffline',
  userSigExpired = 'userSigExpired',
}

export interface RoomKitExitedPayload {
  roomId: string;
  reason: RoomKitExitReason;
}

export type RoomSessionExit = RoomKitExitedPayload | { roomId: string; error: unknown };

export enum RoomKitEvent {
  onRoomExited = 'onRoomExited',
}

export interface RoomKitEventPayloads {
  onRoomExited: (payload: RoomKitExitedPayload) => void;
}

export enum RoomKitInterceptorAction {
  startScreenShare = 'startScreenShare',
}

export type RoomKitInterceptorHandler = () => boolean | void | Promise<boolean | void>;

export enum RoomKitTheme {
  auto = 'auto',
  light = 'light',
  dark = 'dark',
}

export enum RoomKitLanguage {
  zhCN = 'zh-CN',
  enUS = 'en-US',
}

export interface RoomKitThemeOptions {
  themeStyle?: RoomKitTheme | `${RoomKitTheme}`;
  primaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
}

export interface CoursewareItem {
  coursewareId: string;
  url: string;
  name: string;
  ext?: string;
  size?: number;
  totalPageCount?: number;
  previewImageUrl?: string;
}

export interface RoomKitContact {
  userId: string;
  userName?: string;
  avatarUrl?: string;
}

export type RoomKitShareLink = string | ((roomId: string) => string);

/** Built-in controls whose visibility `widgetVisible` can turn off in the conference and education scenes; names match the previous RoomKit package. */
export enum RoomWidget {
  MicWidget = 'MicWidget',
  CameraWidget = 'CameraWidget',
  ScreenShareWidget = 'ScreenShareWidget',
  WhiteboardWidget = 'WhiteboardWidget',
  AnnotationWidget = 'AnnotationWidget',
  RoomChatWidget = 'RoomChatWidget',
  MemberWidget = 'MemberWidget',
  RecordingWidget = 'RecordingWidget',
  AIToolsWidget = 'AIToolsWidget',
  SettingsWidget = 'SettingsWidget',
  LeaveRoomWidget = 'LeaveRoomWidget',
}

export type WidgetVisible = Partial<Record<RoomWidget, boolean>>;

export interface RoomKitUIConfig {
  theme?: RoomKitTheme | `${RoomKitTheme}` | RoomKitThemeOptions;
  language?: RoomKitLanguage | `${RoomKitLanguage}`;
  fontFamily?: string;
  participantViewUI?: ParticipantViewUIComponent;
  shareLink?: RoomKitShareLink;
  widgetVisible?: WidgetVisible;
}
