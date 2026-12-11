import { useRef } from 'react';

/** A press that moves less than this is a tap, not a swipe or a drag. */
const TAP_SLOP = 10;

interface TapPointerEvent {
  clientX: number;
  clientY: number;
  pointerId: number;
  pointerType: string;
  button: number;
}

/**
 * Tells a tap from a swipe on one element: the same pointer goes down and up without
 * moving past TAP_SLOP. Only the primary mouse button counts. Bind the three handlers
 * to `onPointerDown`, `onPointerUp` and `onPointerCancel`.
 */
export function useTap(onTap: () => void) {
  const pressRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;

  function onPointerDown(event: TapPointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }
    pressRef.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function onPointerUp(event: TapPointerEvent) {
    const press = pressRef.current;
    if (event.pointerId !== press?.id) {
      return;
    }
    const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    pressRef.current = null;
    if (moved <= TAP_SLOP) {
      onTapRef.current();
    }
  }

  function onPointerCancel() {
    pressRef.current = null;
  }

  return { onPointerDown, onPointerUp, onPointerCancel };
}
