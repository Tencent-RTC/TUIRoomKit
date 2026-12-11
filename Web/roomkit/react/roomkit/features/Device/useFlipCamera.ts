import { useRef, useState } from 'react';
import { MirrorType, useDeviceState } from 'tuikit-atomicx-react/room';

/* isFrontCamera only updates once switchCamera resolves, so overlapping flips would
   all aim the same way and save the back camera's Disable as the front setting.
   A flip that never settles frees the button after FLIP_TIMEOUT_MS; once a newer
   flip has started, the stale one neither applies its mirror nor clears the lock. */
const FLIP_TIMEOUT_MS = 5000;

/**
 * Flips between the front and back camera. The back camera never mirrors, and the
 * front camera's mirror setting comes back on the return trip. Call it where the
 * button's owner lives: a tile that paging remounts would forget the front setting.
 */
export function useFlipCamera() {
  const { isFrontCamera, switchCamera, localMirrorType, switchMirror } = useDeviceState();

  const frontCameraMirrorRef = useRef<MirrorType | null>(null);
  if (frontCameraMirrorRef.current === null) {
    frontCameraMirrorRef.current = isFrontCamera ? localMirrorType : MirrorType.Auto;
  }
  const [isFlipping, setIsFlipping] = useState(false);
  const isFlippingRef = useRef(false);
  const flipIdRef = useRef(0);

  function setFlipping(value: boolean) {
    isFlippingRef.current = value;
    setIsFlipping(value);
  }

  async function flipCamera() {
    if (isFlippingRef.current) {
      return;
    }
    const id = ++flipIdRef.current;
    setFlipping(true);
    const timer = setTimeout(() => {
      if (id === flipIdRef.current) {
        setFlipping(false);
      }
    }, FLIP_TIMEOUT_MS);
    try {
      // Captured before the await: hook values are render snapshots, unlike Vue refs.
      const toFront = !isFrontCamera;
      if (!toFront) {
        frontCameraMirrorRef.current = localMirrorType;
      }
      await switchCamera({ isFrontCamera: toFront });
      if (id !== flipIdRef.current) {
        return;
      }
      await switchMirror({ mirror: toFront ? frontCameraMirrorRef.current ?? MirrorType.Auto : MirrorType.Disable });
    } finally {
      clearTimeout(timer);
      if (id === flipIdRef.current) {
        setFlipping(false);
      }
    }
  }

  return { isFlipping, flipCamera };
}
