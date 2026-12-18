import { getPlatform } from '@tencentcloud/universal-api';
import ConferenceViewMobile from './inConference/ConferenceViewMobile';
import ConferenceViewPC from './inConference/ConferenceViewPC';
import PreConferenceViewMobile from './preConference/PreConferenceView/PreConferenceViewMobile';
import PreConferenceViewPC from './preConference/PreConferenceView/PreConferenceViewPC';

/**
 * The platform is read from the user agent once at load, so a static pick behaves the
 * same as switching inside a component. Anything that is not a desktop browser
 * (phones, tablets, embedded webviews) gets the mobile view.
 */
export const ConferenceView = getPlatform() === 'pc' ? ConferenceViewPC : ConferenceViewMobile;

/**
 * The conference lobby. Props: `defaultRoomId` (prefills the join input), `resumeRoomId` (shows the
 * return-to-meeting prompt); events: `onCreate`, `onJoin(roomId, password?)`, `onLogout`, `onResumeDismiss`.
 */
export const PreConferenceView = getPlatform() === 'pc' ? PreConferenceViewPC : PreConferenceViewMobile;
export type { PreConferenceViewProps } from './preConference/PreConferenceView/PreConferenceViewPC';
