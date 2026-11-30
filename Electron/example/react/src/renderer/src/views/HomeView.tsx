import { useNavigate } from 'react-router-dom';
import { RoomKitProvider } from '@tencentcloud/roomkit-electron-react';
import { useDeviceStore, useLoginStore } from 'tuikit-atomicx-react-electron';
import { Preconference } from '../features/Preconference';
import { RoomInvitation, useRoomInvitation } from '../features/Invitation';
import { logout } from '../session';
import './HomeView.scss';

export function HomeView() {
  const navigate = useNavigate();
  const { loginState } = useLoginStore();
  const { loginUserInfo } = loginState;
  const { deviceState } = useDeviceStore();
  const { isCameraTesting, isMicrophoneTesting } = deviceState;

  function deviceQuery(): string {
    return `camera=${isCameraTesting ? 1 : 0}&microphone=${isMicrophoneTesting ? 1 : 0}`;
  }

  function goCreate() {
    navigate(`/conference?mode=create&${deviceQuery()}`);
  }

  function goJoin(roomId: string) {
    navigate(`/conference?mode=join&roomId=${encodeURIComponent(roomId)}&${deviceQuery()}`);
  }

  async function onLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  const { incoming, countdown, accept, reject } = useRoomInvitation({ onAccept: goJoin });

  return (
    <RoomKitProvider className="home-root">
      <div className="home-view" aria-label="home-view">
        <Preconference
          userName={loginUserInfo?.nickname || loginUserInfo?.userID || ''}
          avatarUrl={loginUserInfo?.avatarURL}
          onCreate={goCreate}
          onJoin={goJoin}
          onLogout={() => { void onLogout(); }}
        />
        <RoomInvitation
          invitation={incoming}
          countdown={countdown}
          onAccept={() => { void accept(); }}
          onReject={() => { void reject(); }}
        />
      </div>
    </RoomKitProvider>
  );
}

export default HomeView;
