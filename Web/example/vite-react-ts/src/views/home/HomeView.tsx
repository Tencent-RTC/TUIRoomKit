import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getPlatform } from '@tencentcloud/universal-api';
import { LoginStatus, useDeviceState, useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import { PreConferenceView, RoomKitEvent, RoomKitManager, RoomKitProvider, TUIToast, t } from '@tencentcloud/roomkit-web-react';
import { endSession, getSession } from '../../features/Login';
import type { LoginUserInfo } from '../../features/Login';
import { RoomInvitation, RoomInvitationMobile, useRoomInvitation } from '../../features/Invitation';
import { generateRoomId } from '../../utils/generateRoomId';
import './HomeView.scss';

/** Same platform check RoomKit uses to pick its PC or H5 scene, so the invite matches it. */
const isMobile = getPlatform() !== 'pc';

const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
const isReload = navigation?.type === 'reload';

function readCredentials() {
  // The router guard only lets a signed-in user reach this page.
  const user = getSession() as LoginUserInfo;
  return { sdkAppId: user.SDKAppID, userId: user.userID, userSig: user.userSig };
}

export function HomeView({ testEnv }: { testEnv?: boolean }) {
  const [credentials] = useState(readCredentials);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  /** An invite link or a refresh inside a meeting lands here with `?roomId=`. */
  const linkRoomId = searchParams.get('roomId') || '';
  const { login, logout: logoutUser, loginStatus, loginUserInfo } = useLoginState();
  const { getRoomInfo } = useRoomState();
  const { isCameraTesting, isMicrophoneTesting } = useDeviceState();

  const roomContainer = useRef<HTMLDivElement>(null);
  const [showConference, setShowConference] = useState(false);
  const manager = useRef<RoomKitManager | null>(null);

  // Read after an await, so these must be the values of the latest render.
  const latestRef = useRef({ setSearchParams });
  latestRef.current = { setSearchParams };

  function setRoomQuery(roomId?: string) {
    latestRef.current.setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (roomId) {
        next.set('roomId', roomId);
      } else {
        next.delete('roomId');
      }
      return next;
    }, { replace: true });
  }

  /** Carry the preconference preview into the room. */
  function getMediaPreference() {
    return { autoOpenCamera: isCameraTesting, autoOpenMicrophone: isMicrophoneTesting };
  }

  function closeConference() {
    setRoomQuery();
    setShowConference(false);
  }

  async function createMeeting() {
    const mediaPreference = getMediaPreference();
    setShowConference(true);

    const roomId = await generateRoomId(candidate => getRoomInfo({ roomId: candidate }));
    if (!roomId) {
      setShowConference(false);
      return;
    }
    // Cap the name so a long nickname can't push roomName past the create limit.
    const name = [...(loginUserInfo?.userName || credentials.userId)].slice(0, 10).join('');
    const roomKitManager = manager.current;
    if (!roomKitManager || !roomContainer.current) return;
    try {
      await roomKitManager.createAndJoin(roomId, {
        roomName: t('Schedule.DefaultTopic', { name }),
        container: { appendTo: roomContainer.current },
        ...mediaPreference,
      });
      if (manager.current === roomKitManager) setRoomQuery(roomId);
    } catch {
      if (manager.current === roomKitManager) closeConference();
    }
  }

  async function joinMeeting(roomId: string, password?: string) {
    const roomKitManager = manager.current;
    if (!roomKitManager || !roomContainer.current) return;
    const mediaPreference = getMediaPreference();
    setShowConference(true);
    try {
      await roomKitManager.join(roomId, { password, container: { appendTo: roomContainer.current }, ...mediaPreference });
      if (manager.current === roomKitManager) setRoomQuery(roomId);
    } catch {
      if (manager.current === roomKitManager) closeConference();
    }
  }

  async function logout() {
    endSession('logout');
    await logoutUser().catch(() => {});
    navigate('/login', { replace: true });
  }

  const { incoming, countdown, accept: acceptInvitation, reject: rejectInvitation } = useRoomInvitation({
    onAcceptCall: params => joinMeeting(params.roomId, params.password),
  });

  useEffect(() => {
    let disposed = false;
    // A reload drops the SDK connection but keeps the tab's session.
    if (loginStatus !== LoginStatus.LOGINED) {
      login({ ...credentials, testEnv }).catch((error) => {
        if (disposed) {
          return;
        }
        console.error('[Home] Failed to log in:', error);
        TUIToast.error({ message: t('Login.LoginFailed') });
        endSession('expired');
        navigate('/login', { replace: true });
      });
    }
    const roomKitManager = RoomKitManager.getInstance(credentials);
    manager.current = roomKitManager;
    roomKitManager.subscribeEvent(RoomKitEvent.onRoomExited, closeConference);
    return () => {
      disposed = true;
      roomKitManager.unsubscribeEvent(RoomKitEvent.onRoomExited, closeConference);
      manager.current = null;
      RoomKitManager.destroyInstance().catch(error => console.error('[Home] Failed to destroy RoomKitManager:', error));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <RoomKitProvider
      className="home-host"
      scene="conference"
    >
      <div className="home-view">
        {!showConference && (
          <PreConferenceView
            className="home-preconference"
            defaultRoomId={linkRoomId}
            resumeRoomId={isReload ? linkRoomId : ''}
            onCreate={createMeeting}
            onJoin={joinMeeting}
            onLogout={logout}
            onResumeDismiss={() => setRoomQuery()}
          />
        )}
        <div
          ref={roomContainer}
          className="home-conference"
          style={{ display: showConference ? undefined : 'none' }}
        />
        {isMobile
          ? (
            <RoomInvitationMobile
              invitation={incoming}
              countdown={countdown}
              onAccept={acceptInvitation}
              onReject={rejectInvitation}
            />
          )
          : (
            <RoomInvitation
              invitation={incoming}
              countdown={countdown}
              onAccept={acceptInvitation}
              onReject={rejectInvitation}
            />
          )}
      </div>
    </RoomKitProvider>
  );
}

export default HomeView;
