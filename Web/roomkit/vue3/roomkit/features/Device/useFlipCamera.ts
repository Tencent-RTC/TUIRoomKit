import { ref } from 'vue';
import { MirrorType, useDeviceState } from 'tuikit-atomicx-vue3/room';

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

  let frontCameraMirror = isFrontCamera.value ? localMirrorType.value : MirrorType.Auto;
  const isFlipping = ref(false);
  let flipId = 0;

  async function flipCamera() {
    if (isFlipping.value) {
      return;
    }
    const id = ++flipId;
    isFlipping.value = true;
    const timer = setTimeout(() => {
      if (id === flipId) {
        isFlipping.value = false;
      }
    }, FLIP_TIMEOUT_MS);
    try {
      const toFront = !isFrontCamera.value;
      if (!toFront) {
        frontCameraMirror = localMirrorType.value;
      }
      await switchCamera({ isFrontCamera: toFront });
      if (id !== flipId) {
        return;
      }
      await switchMirror({ mirror: toFront ? frontCameraMirror : MirrorType.Disable });
    } finally {
      clearTimeout(timer);
      if (id === flipId) {
        isFlipping.value = false;
      }
    }
  }

  return { isFlipping, flipCamera };
}
