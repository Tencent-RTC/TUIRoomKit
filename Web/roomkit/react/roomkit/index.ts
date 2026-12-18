import TUIRoomEngine from '@tencentcloud/tuiroom-engine-js';
// Host-style isolation; must precede the theme so its `.rk-root *` rules win.
import './base/theme/reset.scss';
import './base/theme/index.scss';
// Registers the built-in locale bundles onto the shared i18n table
import './i18n';
import { registerViews } from './core/roomkitManager/session/viewMount';
import { SCENE_VIEWS, SCHEDULE_VIEW } from './views';

// Core mounts whatever the views layer registers here, so core never imports views.
registerViews({ scenes: SCENE_VIEWS, schedule: SCHEDULE_VIEW });

// Core API
export { RoomLayoutTemplate } from './features/RoomView/layoutRules';
export { RoomKit, ExitReason, RoomScene, RoomWidget, genTestUserSig, setUIConfig, useUIConfig } from './core';
export {
  RoomKitManager,
  RoomKitEvent,
  RoomKitExitReason,
  RoomKitInterceptorAction,
  RoomKitLanguage,
  RoomKitScene,
  RoomKitTheme,
} from './core';
export type {
  CoursewareItem,
  ContactListProvider,
  RoomKitContact,
  ShareLink,
  UIConfig,
  WidgetVisible,
  CreateAndJoinOptions,
  Credentials,
  ExitedPayload,
  GenTestUserSigParams,
  GenTestUserSigResult,
  InterceptorAction,
  InterceptorHandler,
  LegacyRoomKitJoinOptions,
  MediaPreference,
  ParticipantViewUIProps,
  ParticipantViewUIComponent,
  RoomContainer,
  RoomKitContainer,
  RoomKitCreateOptions,
  RoomKitCredentials,
  RoomKitEventPayloads,
  RoomKitEventMap,
  RoomKitExitedPayload,
  RoomKitInterceptorHandler,
  RoomKitJoinOptions,
  RoomKitScheduleOptions,
  RoomKitShareLink,
  RoomKitThemeOptions,
  RoomKitUIConfig,
} from './core';

// Scene views
export { ConferenceView, PreConferenceView } from './views/conference';
export type { PreConferenceViewProps } from './views/conference';
export { PreClassView } from './views';
export type { ClassRole, PreClassViewProps } from './features/Schedule/classTypes';

// i18n
export { i18n, t, useI18n } from './i18n';
export type { Language } from './i18n';

// Copy feedback for TUICopyButton
export { useCopyFeedback } from './base';

// UI config and base components
export {
  RoomKitProvider,
  TUIActionSheet,
  TUIAvatar,
  TUIBadge,
  TUIButton,
  TUICheckbox,
  TUICopyButton,
  TUIDatePicker,
  TUIDialog,
  TUIDropdown,
  TUIDropdownItem,
  TUIDropdownSeparator,
  TUIIcon,
  TUIInput,
  TUIList,
  TUIListItem,
  TUILoading,
  TUIMessageBox,
  TUIOption,
  TUIPopover,
  TUIPopup,
  TUISegmented,
  TUISelect,
  TUISlider,
  TUISwiper,
  TUISwiperItem,
  TUISwitch,
  TUIToast,
  TUITooltip,
  TUIWatermark,
} from './base';
export type {
  ActionSheetAction,
  SwiperChangeSource,
  SwiperDirection,
  ThemeName,
  ThemeOptions,
  UILanguage,
} from './base';

// Icons: named components plus the override types used by setUIConfig({ icons })
export * from './base/icons/named';
export type { IconName, IconOverrides } from './base/icons/names';

// Features for pre-conference assembly
export {
  AudioDeviceMenu,
  checkInsecureContext,
  DeviceDetect,
  LanguageButton,
  MeetingDetailMobile,
  MicLevelIcon,
  ScheduledListMobile,
  ScheduledListPC,
  SchedulePanel,
  SettingsDialogPC,
  ThemeButton,
  useDeviceFault,
  useResolvedContacts,
  useUserIdLookup,
  UserPickerPC,
  VideoDeviceMenu,
} from './features';
export type {
  DeviceDetectEnterPreference,
  PickedContact,
  PickerContact,
  ScheduleFailure,
  ScheduleOutcome,
  ScheduleRoomInput,
  SettingsTab,
} from './features';

TUIRoomEngine.once('ready', () => {
  TUIRoomEngine.callExperimentalAPI(
    JSON.stringify({
      api: 'setFramework',
      params: {
        component: 'TUIRoomKit',
        language: 'react',
      },
    }),
  );
});
