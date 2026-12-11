import { useEffect, useRef, useState } from 'react';
import { getPlatform } from '@tencentcloud/universal-api';
import { useDeviceState, useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import { RoomKitProvider } from '../../../base';
import DeviceDetectMobile from './DeviceDetectMobile';
import DeviceDetectPC from './DeviceDetectPC';
import './DeviceDetect.scss';

/* Same static platform pick as the scene views. */
const PLATFORM_VIEW = getPlatform() === 'pc' ? DeviceDetectPC : DeviceDetectMobile;

export interface DeviceDetectEnterPreference {
  preferCameraOn: boolean;
  preferMicrophoneOn: boolean;
}

export interface DeviceDetectProps {
  /** The class this page is about to enter; it drives the countdown. */
  roomId: string;
  /** Scene token pack for the page chrome; `auto` mirrors the active scene. */
  scene?: string;
  /** The user backed out; the host returns to the lobby. */
  onClose: () => void;
  /** The user confirmed. Tests are already stopped; the host runs the join with
   * this preference and unmounts the page. */
  onEnter: (preference: DeviceDetectEnterPreference) => void;
}

/**
 * The pre-join device check page. Everything about the check closes here:
 * the countdown source, the device tests, and stopping them on confirm.
 * `onClose` returns the user to the lobby; `onEnter` reports the chosen
 * device state, and the host then runs the join and unmounts this page.
 */
export function DeviceDetect({
  roomId,
  scene = 'education',
  onClose,
  onEnter,
}: DeviceDetectProps) {
  const [scheduledStartTime, setScheduledStartTime] = useState<number | undefined>(undefined);
  /* Stays set after confirm: the host unmounts the page, so the button never re-enables mid-exit. */
  const [isEntering, setIsEntering] = useState(false);
  /* Students are the safe default: their hint stays true for everyone while the owner is unknown. */
  const [isStudent, setIsStudent] = useState(true);
  const {
    isCameraTesting,
    isMicrophoneTesting,
    isSpeakerTesting,
    stopCameraTest,
    stopMicrophoneTest,
    stopSpeakerTest,
  } = useDeviceState();
  const { getRoomInfo } = useRoomState();
  const { loginUserInfo } = useLoginState();
  const deviceStateRef = useRef({ isCameraTesting, isMicrophoneTesting, isSpeakerTesting });
  deviceStateRef.current = { isCameraTesting, isMicrophoneTesting, isSpeakerTesting };

  useEffect(() => {
    // The countdown needs the booked start; unknown rooms simply hide it.
    let cancelled = false;
    getRoomInfo({ roomId })
      .then((info) => {
        if (cancelled) return;
        setScheduledStartTime(info?.scheduledStartTime);
        // The classroom treats the room owner as the teacher and everyone else as a
        // student, so the hint follows that same line instead of any lobby-side pick.
        if (info?.roomOwner?.userId) {
          setIsStudent(info.roomOwner.userId !== loginUserInfo?.userId);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [roomId, getRoomInfo, loginUserInfo]);

  async function enterClass() {
    if (isEntering) return;
    setIsEntering(true);
    const { isCameraTesting: cameraOn, isMicrophoneTesting: micOn, isSpeakerTesting: speakerOn }
      = deviceStateRef.current;
    const preference = {
      preferCameraOn: Boolean(cameraOn),
      preferMicrophoneOn: Boolean(micOn),
    };
    // Tests hold the devices; stop them before the join opens camera and mic.
    await Promise.allSettled([
      preference.preferCameraOn ? stopCameraTest() : Promise.resolve(),
      preference.preferMicrophoneOn ? stopMicrophoneTest() : Promise.resolve(),
      speakerOn ? stopSpeakerTest() : Promise.resolve(),
    ]);
    onEnter(preference);
  }

  const PlatformView = PLATFORM_VIEW;

  return (
    /* Self-wrapped in RoomKitProvider like the scene views: hosts render this
       page anywhere in their tree (iframe included), so the education token
       pack and the overlay host must come with it. */
    <RoomKitProvider className="device-detect-shell" scene={scene}>
      <PlatformView
        isStudent={isStudent}
        isEntering={isEntering}
        scheduledStartTime={scheduledStartTime}
        onBack={onClose}
        onConfirm={enterClass}
      />
    </RoomKitProvider>
  );
}

export default DeviceDetect;
