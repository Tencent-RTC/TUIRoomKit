import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { t } from '@tencentcloud/roomkit-electron-react';
import {
  CallRejectionReason,
  ParticipantRole,
  RoomEvent,
  useDeviceStore,
  useLoginStore,
  useRoomParticipantStore,
  useRoomStore,
} from 'tuikit-atomicx-react-electron';
import { parseIncomingInvitation } from '../features/Invitation/invitation';
import { getRoomKit, readCredentials } from '../session';
import { listenForSidePanelVisibility } from './side-panel-window';
import './ConferencePage.scss';

function generateRoomId(): string {
  // String room IDs are the only namespace the Electron engine understands.
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function ConferencePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const device = useDeviceStore();
  const deviceRef = useRef(device);
  deviceRef.current = device;
  const participants = useRoomParticipantStore();
  const participantsRef = useRef(participants);
  participantsRef.current = participants;
  const roomState = useRoomStore();
  const roomStateRef = useRef(roomState);
  roomStateRef.current = roomState;
  const { loginState } = useLoginStore();
  const { loginUserInfo } = loginState;
  const loginUserInfoRef = useRef(loginUserInfo);
  loginUserInfoRef.current = loginUserInfo;

  useEffect(() => {
    let cancelled = false;
    const node = containerRef.current;
    if (!node) {
      navigate('/home', { replace: true });
      return undefined;
    }

    const stopSidePanelWindow = listenForSidePanelVisibility();
    const kit = getRoomKit();
    // A plain path drops mode / roomId / camera / microphone on every exit.
    const offExited = kit.on('exited', () => navigate('/home', { replace: true }));
    const mode = searchParams.get('mode') || 'join';
    const roomId = String(searchParams.get('roomId') || '');
    const openCamera = searchParams.get('camera') === '1';
    const openMicrophone = searchParams.get('microphone') === '1';

    function onCallReceived(payload: unknown) {
      const invitation = parseIncomingInvitation(payload);
      const currentRoomState = roomStateRef.current;
      if (!invitation || !currentRoomState.roomState.currentRoom?.roomID) {
        return;
      }
      void currentRoomState.rejectCall(
        invitation.roomId,
        CallRejectionReason.IN_OTHER_ROOM,
      ).catch((error: unknown) => {
        console.warn('[ConferencePage] Failed to reject busy invitation:', error);
      });
    }
    roomState.subscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);

    // Defer the entry by one microtask and keep it idempotent: a cancelled or
    // already-started pass must never create a second room (rapid route
    // changes / remounts). The entry runs exactly once per mount.
    void Promise.resolve().then(async () => {
      if (cancelled || startedRef.current) {
        return;
      }
      startedRef.current = true;
      try {
        if (mode === 'create') {
          const { userId } = readCredentials();
          const name = [...(loginUserInfoRef.current?.nickname || userId)].slice(0, 10).join('');
          await kit.createAndJoin({
            roomId: generateRoomId(),
            roomName: t('Schedule.DefaultTopic', { name }),
            container: { appendTo: node },
          });
        } else {
          await kit.join({ roomId, container: { appendTo: node } });
        }
        if (cancelled) {
          return;
        }
        const currentRoom = roomStateRef.current.roomState.currentRoom;
        const localParticipant = participantsRef.current.roomParticipantState.localParticipant;
        const userId = loginUserInfoRef.current?.userID;
        const localRole = localParticipant?.role;
        // Missing ownership or role information must not bypass room restrictions.
        const canOpenDisabledDevices = (!!userId && currentRoom?.roomOwner?.userID === userId)
          || localRole === ParticipantRole.OWNER
          || localRole === ParticipantRole.ADMIN;
        const isCameraDisabled = !!currentRoom?.isAllCameraDisabled && !canOpenDisabledDevices;
        const isMicrophoneDisabled = !!currentRoom?.isAllMicrophoneDisabled && !canOpenDisabledDevices;
        if (openCamera && !isCameraDisabled) {
          if (cancelled) {
            return;
          }
          await deviceRef.current.openLocalCamera(true).catch((error: unknown) => {
            console.warn('[ConferencePage] openLocalCamera failed:', error);
          });
        }
        if (openMicrophone && !isMicrophoneDisabled) {
          if (cancelled) {
            return;
          }
          await deviceRef.current.openLocalMicrophone()
            .then(() => {
              if (!cancelled) {
                return participantsRef.current.unmuteMicrophone(currentRoom?.roomID ?? '');
              }
              return undefined;
            })
            .catch((error: unknown) => {
              console.warn('[ConferencePage] openLocalMicrophone failed:', error);
            });
        }
      } catch (error) {
        // kit already surfaces the failure toast; just go back to home.
        console.error('[ConferencePage] enter room failed:', error);
        navigate('/home', { replace: true });
      }
    });

    return () => {
      cancelled = true;
      stopSidePanelWindow();
      offExited();
      roomState.unsubscribeEvent(RoomEvent.ON_CALL_RECEIVED, onCallReceived);
      // leave() is idempotent for a session that already ended via exited.
      void kit.leave();
    };
    // The entry runs exactly once per mount; query values are captured above.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={containerRef} className="conference-page" aria-label="conference-container" />;
}

export default ConferencePage;
