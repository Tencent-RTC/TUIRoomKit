import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginStatus, useLoginState } from 'tuikit-atomicx-react/room';
import { DeviceDetect, PreClassView, RoomKit, RoomKitProvider, RoomScene } from '@tencentcloud/roomkit-web-react';
import type { CoursewareItem, DeviceDetectEnterPreference } from '@tencentcloud/roomkit-web-react';
import { clearAutoLoginRecord } from '../../features/Login/hooks/useLoginSession';
import { forgetResumeRoom, rememberResumeRoom, switchClassRole, useLobbyState } from './lobbyState';
import './HomeView.scss';

const coursewareBase = 'https://web.sdk.qcloud.com/hybrid/room/courseware/';

const coursewareList: CoursewareItem[] = [
  { coursewareId: 'math', url: `${coursewareBase}math.pdf`, name: '椭圆的数学奥秘.pdf', totalPageCount: 9 },
  { coursewareId: 'math-static', url: `${coursewareBase}math-static.pptx`, name: '数学静态课件-认识图形.pptx', totalPageCount: 10 },
  { coursewareId: 'english-dynamic', url: `${coursewareBase}english-dynamic.pptx`, name: '英语动态课件-Animals.pptx', totalPageCount: 10 },
];

function readCredentials() {
  const user = JSON.parse(sessionStorage.getItem('tuiRoom-userInfo') || '{}');
  return { sdkAppId: user.SDKAppID, userId: user.userID, userSig: user.userSig };
}

export function HomeView() {
  const [credentials] = useState(readCredentials);
  const navigate = useNavigate();
  const { login, logout: logoutUser, loginStatus } = useLoginState();
  const roomContainer = useRef<HTMLDivElement>(null);
  const [showClass, setShowClass] = useState(false);
  const [roomKit] = useState(() => RoomKit.getInstance(credentials));
  const { role, resumeRoomId } = useLobbyState();

  /* Pre-join device check: `onJoin` from the lobby only opens this page;
     joinRoom runs when the page emits `onEnter`. */
  const [precheckRoomId, setPrecheckRoomId] = useState('');

  function enterFromLobby(roomId: string) {
    setPrecheckRoomId(roomId);
  }

  /** The classroom container must be visible while the join runs its loading view. */
  async function enterFromPrecheck(preference: DeviceDetectEnterPreference) {
    const roomId = precheckRoomId;
    setShowClass(true);
    setPrecheckRoomId('');
    roomKit.setCoursewareList(coursewareList);
    try {
      await roomKit.join({
        roomId,
        scene: RoomScene.Education,
        container: { appendTo: roomContainer.current! },
        mediaPreference: preference,
      });
      rememberResumeRoom(roomId);
    } catch (error) {
      // RoomKit owns entry alerts and emits exited on failure.
      console.error('[Home] Failed to enter the class:', error);
    }
  }

  async function logout() {
    sessionStorage.removeItem('tuiRoom-userInfo');
    clearAutoLoginRecord();
    forgetResumeRoom();
    await logoutUser().catch(() => {});
    navigate('/login', { replace: true });
  }

  useEffect(() => {
    const offExited = roomKit.on('exited', () => {
      forgetResumeRoom();
      setShowClass(false);
      setPrecheckRoomId('');
    });
    if (loginStatus !== LoginStatus.LOGINED) {
      login(credentials).catch(error => console.error('[Home] Failed to log in:', error));
    }
    return () => {
      offExited();
      RoomKit.destroyInstance();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <RoomKitProvider className="home-host" scene="education">
      <div className="home-view">
        {!showClass && (
          <PreClassView
            className="home-preclass"
            role={role}
            resumeRoomId={resumeRoomId}
            onJoin={enterFromLobby}
            onLogout={logout}
            onRoleChange={switchClassRole}
            onResumeDismiss={forgetResumeRoom}
          />
        )}
        <div
          ref={roomContainer}
          className="home-classroom"
          style={{ display: showClass ? undefined : 'none' }}
        />
        {precheckRoomId && (
          <DeviceDetect
            roomId={precheckRoomId}
            onClose={() => setPrecheckRoomId('')}
            onEnter={enterFromPrecheck}
          />
        )}
      </div>
    </RoomKitProvider>
  );
}

export default HomeView;
