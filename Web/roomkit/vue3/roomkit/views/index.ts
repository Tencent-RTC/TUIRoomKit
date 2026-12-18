import { defineAsyncComponent } from 'vue';
import type { Component } from 'vue';
import { getPlatform } from '@tencentcloud/universal-api';
import type { SceneViews } from '../core';
import { RoomKitScene } from '../core';
import { ConferenceView } from './conference';
import ScheduleView from './conference/preConference/ScheduleView.vue';
// Import by file path: the `./education` barrel would pull the whole scene into the entry.
import EducationLoadingView from './education/EducationLoadingView.vue';

/**
 * The view RoomKit mounts for each scene; the package entry hands it to core.
 * Scenes other than the conference load on demand, so a conference-only host never
 * downloads them. Keep them out of the root entry's static exports for the same reason.
 * Scene wording lives in the scene's i18n namespace in `i18n/locales/<language>/<scene>.ts`.
 */
export const SCENE_VIEWS: SceneViews = {
  [RoomKitScene.conference]: ConferenceView,
  [RoomKitScene.education]: defineAsyncComponent({
    loader: () => import('./education').then(module => module.EducationView),
    loadingComponent: EducationLoadingView,
    // The default 200ms delay would leave the host blank while the chunk downloads.
    delay: 0,
  }),
};

/** The booking panel `RoomKitManager.schedule()` overlays on `document.body`; the package entry hands it to core. */
export const SCHEDULE_VIEW: Component = ScheduleView;

/**
 * The education lobby, loaded on demand like the education scene so conference-only hosts never
 * download it. Props: `role`, `resumeRoomId`; events: `join`, `logout`, `roleChange`, `resumeDismiss`,
 * `booked` (a new class was booked, PC only) and `invite` (an invite text or class link was copied).
 * H5 is student-only: the mobile lobby has no `role` prop and never shows teacher actions.
 */
export const PreClassView = defineAsyncComponent({
  loader: (): Promise<{ default: Component }> => (getPlatform() === 'pc'
    ? import('./education/PreClassView/PreClassViewPC.vue')
    : import('./education/PreClassView/PreClassViewMobile.vue')),
  loadingComponent: EducationLoadingView,
  delay: 0,
});
