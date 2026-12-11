import { useRef, useState } from 'react';
import { useDeviceState, useRoomState } from 'tuikit-atomicx-react/room';

/**
 * The class is already joined, so remote streams play under the dialog.
 * Local camera and microphone stay on the device-test path until confirm.
 */
export function useDeviceDetectDialog(
  leave: () => void,
  options: { keepOpenOnLeave?: boolean } = {},
) {
  /** Open from mount: the joined scene must never peek out before the dialog. */
  const [deviceCheckOpen, setDeviceCheckOpen] = useState(true);
  const settled = useRef(false);
  const { currentRoom } = useRoomState();
  const {
    isCameraTesting,
    isMicrophoneTesting,
    stopCameraTest,
    stopMicrophoneTest,
    openLocalCamera,
    openLocalMicrophone,
    unmuteLocalAudio,
  } = useDeviceState();

  async function confirmDeviceCheck() {
    if (settled.current) {
      return;
    }
    settled.current = true;
    const cameraOn = isCameraTesting;
    const micOn = isMicrophoneTesting;
    if (cameraOn) {
      await stopCameraTest().catch(() => {});
    }
    if (micOn) {
      await stopMicrophoneTest().catch(() => {});
    }
    setDeviceCheckOpen(false);
    if (!currentRoom) {
      return;
    }
    if (cameraOn) {
      await openLocalCamera().catch(error => console.error('Failed to open camera:', error));
    }
    if (micOn) {
      await openLocalMicrophone()
        .then(() => unmuteLocalAudio())
        .catch(error => console.error('Failed to open microphone:', error));
    }
  }

  function onDeviceCheckOpenChange(open: boolean) {
    if (settled.current) {
      return;
    }
    if (open) {
      setDeviceCheckOpen(true);
      return;
    }
    settled.current = true;
    /* Fullscreen lobbies keep the dialog (and its cover) up until the scene
       unmounts, so the in-room view never flashes on the way back. */
    if (!options.keepOpenOnLeave) {
      setDeviceCheckOpen(false);
    }
    leave();
  }

  return {
    deviceCheckOpen,
    confirmDeviceCheck,
    onDeviceCheckOpenChange,
  };
}
