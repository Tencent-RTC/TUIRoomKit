import { getPlatform } from '@tencentcloud/universal-api';
import ConferenceViewMobile from './inConference/ConferenceViewMobile.vue';
import ConferenceViewPC from './inConference/ConferenceViewPC.vue';
import PreConferenceViewMobile from './preConference/PreConferenceView/PreConferenceViewMobile.vue';
import PreConferenceViewPC from './preConference/PreConferenceView/PreConferenceViewPC.vue';

/**
 * The platform is read from the user agent once at load, so a static pick behaves the
 * same as switching inside a component. Anything that is not a desktop browser
 * (phones, tablets, embedded webviews) gets the mobile view.
 */
export const ConferenceView = getPlatform() === 'pc' ? ConferenceViewPC : ConferenceViewMobile;

/**
 * The conference lobby. Props: `defaultRoomId` (prefills the join input), `resumeRoomId` (shows the
 * return-to-meeting prompt); events: `create`, `join(roomId, password?)`, `logout`, `resumeDismiss`.
 */
export const PreConferenceView = getPlatform() === 'pc' ? PreConferenceViewPC : PreConferenceViewMobile;
