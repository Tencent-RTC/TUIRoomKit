import type { ComponentType } from 'react';
import type { ThemeName, ThemeOptions, UIConfig as BaseUIConfig } from '../../base';
import type { CreateRoomOptions, RoomParticipant, VideoStreamType } from 'tuikit-atomicx-react/room';
import type { RoomKitContainer, RoomKitCredentials, RoomKitInterceptorHandler, RoomKitContact, RoomKitShareLink, WidgetVisible } from '../roomkitManager/types';

export { RoomWidget } from '../roomkitManager/types';
export type { CoursewareItem, WidgetVisible } from '../roomkitManager/types';

export type ContactListProvider = () => RoomKitContact[] | Promise<RoomKitContact[]>;
export type ShareLink = RoomKitShareLink;

export interface UIConfig extends BaseUIConfig {
  theme?: ThemeName | ThemeOptions;
  /**
   * Replaces the built-in overlay on every participant view; receives `participant` and `streamType` props.
   * Pass `undefined` to restore the built-in overlay.
   * Its root must be transparent and set `pointer-events: none` so the video and on-tile interactions stay usable.
   */
  participantViewUI?: ParticipantViewUIComponent;
  /** Invitation link shown in room info. An empty string hides it; `undefined` restores the page URL. */
  shareLink?: ShareLink;
  /** Replaces the IM friend list in invite and schedule pickers; `undefined` restores the friend list. */
  contactList?: ContactListProvider;
  /**
   * `false` hides a built-in control; calls merge, and `undefined` shows every control again.
   * `true` only lifts this hiding: a control still follows its own rules, such as role checks.
   * Hiding `LeaveRoomWidget` leaves exiting to the host page.
   * The education scene has no `WhiteboardWidget`, `RecordingWidget` or `AIToolsWidget` control,
   * and on mobile no `ScreenShareWidget`, `MemberWidget` or `SettingsWidget` control, so those keys do nothing there.
   */
  widgetVisible?: WidgetVisible;
}

/**
 * Which scene view RoomKit mounts for a room. Each value is also an i18n namespace:
 * reword a scene's copy with i18next's `i18n.addResourceBundle(language, scene, translations, true, true)`,
 * for example `i18n.addResourceBundle('en-US', RoomScene.Education, { 'Room.RoomEnded': 'Class is over' }, true, true)`.
 * Add the scene copy for every language you support: a key found only in another
 * language's scene copy wins over the current language's base copy.
 */
export enum RoomScene {
  Conference = 'conference',
  Education = 'education',
}

export type RoomContainer = RoomKitContainer;

/**
 * Devices the local user prefers on after entering. A preference, not a guarantee: it is
 * applied after the entry resolves, skipped while the room disables the device for everyone
 * (unless the user is the host or an admin), and capture failures never fail the entry.
 * Read the actual state from `useDeviceState()`.
 */
export interface MediaPreference {
  preferMicrophoneOn?: boolean;
  preferCameraOn?: boolean;
}

/** User actions a host can intercept with `onWill`. */
export type InterceptorAction = 'startScreenShare';

/** Return `false` (or resolve to `false`) to cancel the action; any other result lets it continue. */
export type InterceptorHandler = RoomKitInterceptorHandler;

export enum ExitReason {
  EnterFailed = 'EnterFailed',
  RoomLeave = 'RoomLeave',
  RoomDismiss = 'RoomDismiss',
  KickedOut = 'KickedOut',
  KickedOffline = 'KickedOffline',
  UserSigExpired = 'UserSigExpired',
}

export type Credentials = RoomKitCredentials;

export interface LegacyRoomKitJoinOptions {
  roomId: string;
  container: RoomContainer;
  password?: string;
  /**
   * Defaults to `RoomScene.Conference`. The room does not record its scene, so every
   * participant of a room must pass the same value; otherwise they see different UIs.
   */
  scene?: RoomScene;
  mediaPreference?: MediaPreference;
}

export interface CreateAndJoinOptions extends LegacyRoomKitJoinOptions, CreateRoomOptions {}

export interface ExitedPayload {
  roomId: string;
  reason: ExitReason;
  error?: unknown;
  /** @deprecated Retained for compatibility. Entry failures no longer trigger an automatic leave. */
  cleanupPending?: boolean;
}

export interface RoomKitEventMap {
  exited: ExitedPayload;
}

/** Props RoomKit passes to the `participantViewUI` component set through `setUIConfig`. */
export interface ParticipantViewUIProps {
  participant: RoomParticipant;
  streamType: VideoStreamType;
}

export type ParticipantViewUIComponent = ComponentType<ParticipantViewUIProps>;
