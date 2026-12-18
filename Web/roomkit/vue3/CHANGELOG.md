# CHANGELOG

**English** | [简体中文](./CHANGELOG.zh-CN.md)

---

## [7.3.0] - 2026-12-18

### Added

- Added `RoomKitManager` with a consistent API across platforms for joining and leaving rooms, scheduling with a chosen room ID, UI configuration, contacts, courseware, exit events and screen sharing interceptors. You can continue using `RoomKit`. Both APIs share the same account and room session.
- Set `theme: 'auto'` to follow the system theme.
- Added a quality monitoring panel for PC and H5 meetings. It shows latency, packet loss, upload and download rates, and real-time statistics for audio, video and screen sharing.

### Changed

- `RoomKitManager.setCoursewareList()` and `RoomKit.setCoursewareList()` now update the current classroom immediately. Passing `[]` clears preset courseware without removing local uploads.
- Improved participant search and invitations. Users already in the meeting cannot be invited again. Ending a meeting and signing out now require confirmation.
- Upgraded `tuikit-atomicx-vue3` to 6.8.2 and `@tencentcloud/tuiroom-engine-js` to 4.3.8 (`trtc-cloud-js-sdk` 2.16.2).

### Upgrade notes

- Calls to `RoomKit.join(options)` are unchanged. If you explicitly typed `options` as `RoomKitJoinOptions` in TypeScript, use `LegacyRoomKitJoinOptions` instead. `RoomKitJoinOptions` now applies to `RoomKitManager.join(roomId, options)`.
- Screen sharing on Electron now detects the host bridge automatically. `RoomKit.setScreenSourceProvider()` and the `ScreenSourceProvider`, `ScreenSource` and `ScreenPermissionStatus` types are no longer public. Hosts that used these APIs should integrate `electron/main.cjs` and `electron/preload.cjs` instead.

## [7.2.0] - 2026-12-11

### Added

- The education scene supports courseware: added `RoomKit.setCoursewareList(coursewareList)` and the `CoursewareItem` type. Pass the list before entering a class, and teachers can open PPT, PDF, document, and image courseware in class.
- Added the `DeviceDetect` export, so hosts can check the camera, microphone, and speaker on their own pre-join page and pass the result to `createAndJoin` / `join` as `mediaPreference`.
- Scheduling a room now accepts a typed userId as an attendee once the user is verified to exist.
- The class info panel now shows local network info (signal strength, latency, packet loss, and more).

### Changed

- Upgraded `tuikit-atomicx-vue3` to 6.8.0 and `@tencentcloud/tuiroom-engine-js` to 4.3.6 (`trtc-cloud-js-sdk` 2.16.1).
- The default publishing bitrate for screen sharing and the whiteboard is now 3000 kbps.
- The education pre-class device check moved to the host's pre-join page, and no longer pops up again after entering the class.
- Improved the in-room chat message list, input box, and member join/leave notices; aligned the education UI across PC, H5, and Electron.
- The participant button no longer shows a badge when the count is 0; screen sharing now checks whether sharing is allowed before it starts.

### Fixed

- Fixed streams not stopping after a view was unmounted, which kept pulling off-page video after paging and later prevented the local camera from opening.
- Fixed annotations binding to the hidden shared view in PC mini-window mode.
- Fixed the misplaced dropdown in device detection.

## [7.1.8] - 2026-11-30

### Added

- Pre-room pages now ship in RoomKit: added the `PreConferenceView` export (conference lobby, adapts to PC and mobile) and the `PreClassView` export (education lobby, loaded on demand; student-only on H5), so hosts no longer need to build their own lobby.
- The education scene can hide the invitation link: after `setUIConfig({ shareLink: '' })`, the link is no longer shown in class info, class details, the mobile pre-class page, or the invitation text.
- Inside an app WebView (page URL with `tuikit_host=uniapp-x`), camera/microphone fault dialogs point to the app's system permission, "Open settings" opens the app's settings page, and no page reload is offered.

### Changed

- The `schedule` prop of `SchedulePanel` is now optional; when omitted, RoomKit books and updates scheduled rooms itself.
- The Electron screen-share picker selects the first screen by default, and sources without a thumbnail no longer show a broken image.

### Fixed

- Fixed screen sharing on Windows reporting a system permission problem when the source is occupied or refuses capture; it now asks the user to pick another source.

## [7.1.7] - 2026-11-24

### Changed

- Internal style changes to the Electron screen-share picker dialog.

## [7.1.6] - 2026-11-23

### Fixed

- Fixed published bundles importing `isElectron` from `@tencentcloud/tuiroom-engine-js/src/utils/environment`, a source-only subpath that does not exist in the published engine package and broke consumer builds. The Electron environment check now ships in the package's own `utils/environment`.

## [7.1.5] - 2026-11-23

### Added

- Screen sharing on Electron. The package ships `electron/main.cjs` and `electron/preload.cjs` for the host, and `RoomKit` adds the `setScreenSourceProvider(provider | null)` API with `ScreenSource`, `ScreenSourceProvider`, and `ScreenPermissionStatus` exported from the package entry. When the preload bridge is present, the built-in `ElectronScreenSourcePicker` replaces the browser dialog: it lists screens and windows with live previews, can share system audio, and walks the user through the macOS screen-recording permission when it is denied. Education classrooms register the Electron provider automatically, and passing `null` restores the browser's built-in picker flow.
- PC device fault dialogs now cover system-permission denials, unplugged devices, and denied screen recording, telling the user the cause and the fix.

## [7.1.4] - 2026-11-20

### Added

- Scheduling a class supports adding members by userId. `UserPickerPC` adds a `canAddByUserId` prop: when the typed keyword is a valid, existing userId, an "add by userId" row appears, and pressing Enter or clicking it adds the account. An invalid format shows a userId format hint, and a non-existent userId shows "not found".
- The picked list can show userIds that are not in the contacts.
- `contactData` adds `isValidUserId` and `useUserIdLookup`, with `useUserIdLookup` exported from the package entry.
- Added `TUICopyButton` and `TUIIconButton` base components. `TUICopyButton` switches between copy and check icons with green copied feedback, and supports `sm` / `lg` sizes and `neutral` / `brand` tones; `TUIIconButton` is a 22px icon-only button with built-in hover / active / focus states. Both are exported from the package entry.
- `TUIPopover` adds a `bare` prop that removes the overlay's own background, border, radius, shadow, and padding so the content can draw its own card. It is off by default and not used together with `showArrow`.
- `copyTextToClipboard` and the new `useCopyFeedback` headless hook move into `base`, with `useCopyFeedback` exported from the package entry.
- The icon set adds `logout` (`IconLogout`).

## [7.1.3] - 2026-11-18

### Added

- `RoomKitJoinOptions` adds `mediaPreference` (`preferMicrophoneOn` / `preferCameraOn`) to turn devices on after entering. A device is skipped while the room disables it for everyone, unless the user is the host or an admin, so large rooms that mute everyone no longer take upstream audio slots on entry.
- The room chat shows a new-message count when you scroll up, and the education scene enables it.
- Education chat shows lines when the teacher removes a student or grants or revokes whiteboard access.

### Changed

- In education rooms, the class timer counts from the booked start time. A class entered early shows no timer until the booked time arrives.
- Education teachers no longer get a toast after turning off a student's microphone or camera, or after removing a student. Teachers no longer get a toast when a student joins.
- Trophy celebration messages are sent to online members only, so a rejoin or page refresh never replays them.
- The education mobile chat placeholder follows the class mode and says when the teacher has muted class chat.
- 1v1 classes no longer show mute-all or chat silence.

### Fixed

- Fixed students being unable to erase their earlier strokes after whiteboard access is granted again.
- Fixed screen sharing failing to start on Safari while the whiteboard is open.
- Fixed the whiteboard toolbar not following the RoomKit language.
- Fixed the education leave message sometimes not reaching the chat.
- Fixed the H5 education keyboard covering the chat composer, portrait being read as landscape while typing on iOS, and doubled side insets in landscape on Chrome for iOS.
- Fixed the whiteboard access icon and the English roster column widths in education rooms.

## [7.1.2] - 2026-11-13

### Added

- Education small class (1v6) on PC and mobile, including mute-all, chat silence, and enter/leave class messages.
- `setUIConfig` adds `widgetVisible` to hide built-in toolbar controls in both the conference and education scenes.

### Changed

- The default publish bitrate for screen sharing and the whiteboard is 5000 kbps. Schedule durations are now 15/30/45 minutes and 1/2/3 hours.
- The in-room participant count uses the server `participantCount`. The default meeting or class name keeps only the first 10 characters of the user name.
- Education video tiles no longer draw an authorization border. Leaving a class no longer resets the virtual background.

### Fixed

- Fixed the education loading blank screen, the share tab showing in student settings, the member-list layout changing when screen sharing starts, and enter/leave class messages not being sent.
- Logging in past the package DAU limit (72000) now prompts an upgrade. Failed room operations toast by error code.
- Fixed the education mobile layout, whiteboard undo/redo, button icon alignment, and the Tab focus ring.

## [7.1.1] - 2026-11-05

### Changes

- Added entry points for Teacher/Student roles
- Added support for both landscape and portrait orientations on mobile devices for educational scenarios

## [7.1.0] - 2026-10-30

### Changed

- Upgraded `tuikit-atomicx-vue3` to 6.7.0.
- Added support for 1-on-1 educational scenarios.

## [7.0.3] - 2026-10-30

### Changed

- Upgraded `@tencentcloud/tuiroom-engine-js` to 4.3.2, which fixes a local video mirroring issue.
- Removed the microphone test and speaker test from the audio device menu.
- A general participant's whiteboard is now closed automatically when the host disables screen sharing for everyone.

### Fixed

- Fixed rapidly tapping the flip camera button on H5 leaving the camera or mirror in the wrong state. The button is now disabled until the switch completes.
- Fixed participants not being notified when the host starts real-time transcription.
- Fixed CJK captions overflowing the single-line caption window and pushing the text out of view.
- Fixed items in the PC toolbar "More" menu showing the wrong icon, or a stale label after switching languages.

## [7.0.2] - 2026-10-29

### Changed

- Upgraded `tuikit-atomicx-vue3` to 6.6.3.

### Fixed

- Fixed the remote camera video on H5 switching from cover to contain after a screen share ends.
- Fixed the microphone button on H5 showing as on, not responding to taps, and giving no disabled hint after joining a room where all microphones are muted.
- Fixed rounded video corners not taking effect in Safari, and the speaking halo on video tiles being clipped.

## [7.0.1] - 2026-10-28

### Added

- Added whiteboard annotation feature

## [7.0.0] - 2026-10-23

### Added

- Initial release of the `@tencentcloud/roomkit-web-vue3` v7.0.0 npm package, a fully rebuilt Vue 3 conference UI kit based on the `atomicx` state layer. Bundled in both ESM and CJS formats with full TypeScript declarations.
- Added a new class-based imperative core API: `RoomKit`, with `RoomLayoutTemplate`, `ExitReason`, and strongly typed `RoomKitJoinOptions` / `RoomKitEventMap`.
- Added the `ConferenceView` scene view, covering both PC and mobile (H5) experiences out of the box.
- Supported full in-meeting capabilities: video layout switching, camera/microphone device management, screen sharing, in-room chat, member management, meeting scheduling, cloud recording, real-time captions (transcription), interactive whiteboard, mini-window mode, and video effects.
- Added pre-conference assembly features: `SchedulePanel`, `ScheduledListPC` / `ScheduledListMobile`, `MeetingDetailMobile`, `SettingsDialogPC`, `AudioDeviceMenu`, `VideoDeviceMenu`, `LanguageButton`, `ThemeButton`, and `useDeviceFault`.
- Added theming (`ThemeName`), i18n (`i18n` / `t` / `useI18n`), UI configuration (`RoomKitProvider` / `setUIConfig` / `useUIConfig`) with icon overrides, and a complete set of `TUI*` base components.

### Changed

- Major version bump: v7.0.0 replaces the deprecated v6.x line (`@tencentcloud/roomkit-web-vue3` ≤ 6.2.x). The public API is not backward compatible with v6.x.
