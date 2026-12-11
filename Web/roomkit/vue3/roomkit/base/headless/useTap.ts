/** A press that moves less than this is a tap, not a swipe or a drag. */
const TAP_SLOP = 10;

/**
 * Tells a tap from a swipe on one element: the same pointer goes down and up without
 * moving past TAP_SLOP. Only the primary mouse button counts. Bind the three handlers
 * to `pointerdown`, `pointerup` and `pointercancel`.
 */
export function useTap(onTap: () => void) {
  let press: { x: number; y: number; id: number } | null = null;

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    press = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function onPointerUp(event: PointerEvent) {
    if (event.pointerId !== press?.id) {
      return;
    }
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    press = null;
    if (moved <= TAP_SLOP) {
      onTap();
    }
  }

  function onPointerCancel() {
    press = null;
  }

  return { onPointerDown, onPointerUp, onPointerCancel };
}
