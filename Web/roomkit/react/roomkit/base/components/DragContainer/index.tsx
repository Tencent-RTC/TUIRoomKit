import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { clampBox, useDrag } from '../../headless/useDrag';
import type { DragContainerEdge, DragContainerPosition } from './types';
import './index.scss';

export interface TUIDragContainerProps {
  /** `closest()` selector of the element the container moves within. Defaults to the parent; `window` follows the viewport. */
  boundary?: string;
  /** Selector of an element inside the boundary whose top edge the container stays above. */
  avoid?: string;
  /** Gap kept from every boundary edge. */
  padding?: number;
  minWidth?: number;
  minHeight?: number;
  draggable?: boolean;
  resizable?: boolean;
  /** Edges that offer a resize handle. */
  edges?: DragContainerEdge[];
  /** Double click restores the default placement and size. */
  resettable?: boolean;
  /** Pointer targets matching this selector never start a drag or a reset. */
  ignore?: string;
  /** Pointer targets must match this selector to start a drag; empty drags the whole container. */
  handle?: string;
  /** Reaching the boundary bottom keeps the container glued to it. */
  pinnable?: boolean;
  /** `null` keeps the default bottom-centered placement. */
  position?: DragContainerPosition | null;
  /** `null` keeps the width from CSS. */
  width?: number | null;
  /** `null` keeps the height from CSS, so the box grows with its content. */
  height?: number | null;
  onPositionChange?: (position: DragContainerPosition | null) => void;
  onWidthChange?: (width: number | null) => void;
  onHeightChange?: (height: number | null) => void;
  onReset?: () => void;
  /** Fired while a drag or an edge resize is in progress; parents can pin content. */
  onInteractionChange?: (interaction: { isDragging: boolean; isResizing: boolean }) => void;
  className?: string;
  style?: CSSProperties;
  onPointerDown?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerEnter?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerLeave?: (event: ReactPointerEvent<HTMLDivElement>) => void;
  children?: ReactNode;
}

const PIN_BOTTOM_EPSILON = 0.5;
const RESIZE_HANDLE_SELECTOR = '.rk-drag-container-resize';

interface BoundaryRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function TUIDragContainer(props: TUIDragContainerProps) {
  const {
    boundary = '',
    avoid = '',
    padding = 16,
    minWidth = 0,
    minHeight = 0,
    draggable = true,
    resizable = true,
    edges,
    resettable = true,
    ignore = 'button, a, input, textarea, select, [data-drag-ignore]',
    handle = '',
    pinnable = true,
    position = null,
    width = null,
    height = null,
    onPositionChange,
    onWidthChange,
    onHeightChange,
    onReset,
    onInteractionChange,
    className,
    style,
    onPointerDown,
    onPointerEnter,
    onPointerLeave,
    children,
  } = props;
  const edgeList: DragContainerEdge[] = edges ?? ['left', 'right'];

  const rootRef = useRef<HTMLDivElement | null>(null);
  const boundaryRef = useRef<HTMLElement | null>(null);
  const bottomGapRef = useRef(padding);
  const [bottomGap, setBottomGap] = useState(padding);
  const [isResetting, setIsResetting] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0 });
  const resizeOrigin = useRef({ width: 0, height: 0, x: 0, y: 0 });
  const activeEdge = useRef<DragContainerEdge | null>(null);

  // Latest props/values for stable drag callbacks.
  const latest = useRef({
    avoid, padding, minWidth, minHeight, draggable, resizable, resettable, ignore, handle, pinnable, position, width, height,
  });
  latest.current = {
    avoid, padding, minWidth, minHeight, draggable, resizable, resettable, ignore, handle, pinnable, position, width, height,
  };
  const emitPositionRef = useRef(onPositionChange);
  emitPositionRef.current = onPositionChange;
  const emitWidthRef = useRef(onWidthChange);
  emitWidthRef.current = onWidthChange;
  const emitHeightRef = useRef(onHeightChange);
  emitHeightRef.current = onHeightChange;
  const syncRef = useRef<() => void>(() => {});

  const isWindowBoundary = boundary === 'window';

  function isVerticalEdge(edge: DragContainerEdge): boolean {
    return edge.includes('left') || edge.includes('right');
  }

  function isIgnored(target: EventTarget | null): boolean {
    const selector = [latest.current.ignore, RESIZE_HANDLE_SELECTOR].filter(Boolean).join(', ');
    return target instanceof Element && Boolean(target.closest(selector));
  }

  /** Viewport geometry of the boundary; the window acts as the boundary for fixed containers. */
  function boundaryRect(): BoundaryRect | null {
    if (isWindowBoundary) {
      return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    }
    const boundaryEl = boundaryRef.current;
    if (!boundaryEl) {
      return null;
    }
    const rect = boundaryEl.getBoundingClientRect();
    return { left: rect.left, top: rect.top, width: boundaryEl.clientWidth, height: boundaryEl.clientHeight };
  }

  function offsetIn(rect: { left: number; top: number }, element: HTMLElement) {
    const box = element.getBoundingClientRect();
    return { x: box.left - rect.left, y: box.top - rect.top };
  }

  function avoidInset(boundaryEl: HTMLElement): number {
    const avoided = latest.current.avoid ? boundaryEl.querySelector<HTMLElement>(latest.current.avoid) : null;
    if (!avoided) {
      return 0;
    }
    return Math.max(0, boundaryEl.getBoundingClientRect().bottom - avoided.getBoundingClientRect().top);
  }

  function measureGaps(boundaryEl: HTMLElement | null) {
    const bottom = latest.current.padding + (boundaryEl ? avoidInset(boundaryEl) : 0);
    if (bottom > bottomGapRef.current) {
      bottomGapRef.current = bottom;
      setBottomGap(bottom);
    }
    return { top: latest.current.padding, bottom };
  }

  /** The area the container may occupy, inset by the gaps, in boundary coordinates. */
  function paddedBounds(
    rect: { width: number; height: number },
    gaps: { top: number; bottom: number },
  ) {
    return {
      x: latest.current.padding,
      y: gaps.top,
      width: Math.max(0, rect.width - latest.current.padding * 2),
      height: Math.max(0, rect.height - gaps.top - gaps.bottom),
    };
  }

  function samePosition(a: DragContainerPosition, b: DragContainerPosition): boolean {
    return a.x === b.x
      && a.y === b.y
      && Boolean(a.pinnedToBottom) === Boolean(b.pinnedToBottom)
      && a.bottomOffset === b.bottomOffset;
  }

  /**
   * Keeps the container inside the boundary. Reaching the bottom pins it there so
   * later content growth moves upward. A sync keeps an existing pin and its gap.
   */
  function clampPosition(x: number, y: number, source: 'drag' | 'sync'): DragContainerPosition | null {
    const root = rootRef.current;
    const rect = boundaryRect();
    if (!rect || !root) {
      return null;
    }
    const gaps = measureGaps(isWindowBoundary ? null : boundaryRef.current);
    const bounds = paddedBounds(rect, gaps);
    const clamped = clampBox(x, y, root.offsetWidth, root.offsetHeight, bounds);
    if (!latest.current.pinnable) {
      return { x: clamped.x, y: clamped.y, pinnedToBottom: false };
    }
    const reachedBottom = clamped.y >= bounds.y + Math.max(0, bounds.height - root.offsetHeight) - PIN_BOTTOM_EPSILON;
    const keepPin = source === 'sync' && Boolean(latest.current.position?.pinnedToBottom);
    if (!reachedBottom && !keepPin) {
      return { x: clamped.x, y: clamped.y, pinnedToBottom: false };
    }
    const bottomOffset = source === 'drag'
      ? gaps.bottom
      : Math.max(latest.current.position?.bottomOffset ?? gaps.bottom, gaps.bottom);
    return {
      x: clamped.x,
      y: Math.max(gaps.top, rect.height - root.offsetHeight - bottomOffset),
      pinnedToBottom: true,
      bottomOffset,
    };
  }

  /** Clamps a size between its minimum and the space the boundary offers. */
  function clampSize(next: number, min: number, max: number, range: number): number {
    const limit = Math.max(0, Math.min(range, max));
    return Math.min(Math.max(next, Math.min(min, limit)), limit);
  }

  /** An empty `handle` drags from anywhere on the container. */
  function matchesHandle(target: EventTarget | null): boolean {
    return !latest.current.handle || (target instanceof Element && Boolean(target.closest(latest.current.handle)));
  }

  const { isDragging } = useDrag(rootRef, {
    handle: event => latest.current.draggable
      && Boolean(boundaryRect())
      && !isIgnored(event.target)
      && matchesHandle(event.target),
    onStart: () => {
      const rect = boundaryRect();
      if (rect && rootRef.current) {
        dragOrigin.current = latest.current.position ?? offsetIn(rect, rootRef.current);
      }
    },
    onDrag: ({ dx, dy }) => {
      const next = clampPosition(dragOrigin.current.x + dx, dragOrigin.current.y + dy, 'drag');
      emitPositionRef.current?.(next ?? latest.current.position);
    },
    onEnd: (moved) => {
      if (moved && latest.current.position) {
        const next = clampPosition(
          latest.current.position.x,
          latest.current.position.y,
          'drag',
        ) ?? latest.current.position;
        emitPositionRef.current?.(next);
      }
    },
  });

  const { isDragging: isResizing } = useDrag(rootRef, {
    handle: (event) => {
      if (!latest.current.resizable) {
        return false;
      }
      const handleEl = event.target instanceof Element ? event.target.closest(RESIZE_HANDLE_SELECTOR) : null;
      activeEdge.current = (handleEl?.getAttribute('data-dir') as DragContainerEdge | null) ?? null;
      return Boolean(activeEdge.current) && Boolean(boundaryRect());
    },
    onStart: () => {
      const rect = boundaryRect();
      const root = rootRef.current;
      if (rect && root) {
        const offset = offsetIn(rect, root);
        resizeOrigin.current = { width: root.offsetWidth, height: root.offsetHeight, x: offset.x, y: offset.y };
      }
    },
    onDrag: ({ dx, dy }) => {
      if (activeEdge.current) {
        resizeBy(activeEdge.current, dx, dy);
      }
    },
    onEnd: () => {
      // Sync after React commits the resized width/position.
      requestAnimationFrame(() => syncRef.current());
    },
  });

  /**
   * Resizes keeping the edge opposite the pointer fixed. A centered container grows
   * from the middle (width only); a vertical resize needs a moved container.
   */
  function resizeBy(edge: DragContainerEdge, dx: number, dy: number) {
    const rect = boundaryRect();
    if (!rect) {
      return;
    }
    const gaps = measureGaps(isWindowBoundary ? null : boundaryRef.current);
    const bounds = paddedBounds(rect, gaps);
    const { width: startWidth, height: startHeight, x: startX, y: startY } = resizeOrigin.current;
    if (!latest.current.position) {
      if (isVerticalEdge(edge)) {
        const next = clampSize(
          startWidth + (edge.includes('left') ? -dx : dx) * 2,
          latest.current.minWidth,
          Number.POSITIVE_INFINITY,
          bounds.width,
        );
        emitWidthRef.current?.(next);
      }
      return;
    }
    const horizontal = isVerticalEdge(edge);
    const vertical = edge.includes('top') || edge.includes('bottom');
    let w = startWidth;
    let h = startHeight;
    if (horizontal) {
      w += edge.includes('left') ? -dx : dx;
    }
    if (vertical) {
      h += edge.includes('bottom') ? dy : -dy;
    }
    const right = startX + startWidth;
    const bottom = startY + startHeight;
    // The edge opposite the pointer stays put, so growth stops at the boundary.
    const maxW = edge.includes('left')
      ? Math.min(bounds.width, right - bounds.x)
      : Math.min(bounds.width, bounds.x + bounds.width - startX);
    const maxH = edge.includes('top')
      ? Math.min(bounds.height, bottom - bounds.y)
      : Math.min(bounds.height, bounds.y + bounds.height - startY);
    w = clampSize(w, latest.current.minWidth, maxW, bounds.width);
    h = clampSize(h, latest.current.minHeight, maxH, bounds.height);
    emitWidthRef.current?.(w);
    if (vertical || latest.current.height != null) {
      emitHeightRef.current?.(h);
    }
    const current = latest.current.position;
    emitPositionRef.current?.({
      x: edge.includes('left') ? right - w : startX,
      y: edge.includes('top') ? bottom - h : startY,
      pinnedToBottom: current.pinnedToBottom,
      bottomOffset: current.bottomOffset,
    });
  }

  /** Re-clamps after the boundary, the container, or the avoided element changes size. */
  syncRef.current = () => {
    const root = rootRef.current;
    const rect = boundaryRect();
    if (!rect || !root) {
      return;
    }
    const bounds = paddedBounds(rect, measureGaps(isWindowBoundary ? null : boundaryRef.current));
    if (latest.current.width != null) {
      emitWidthRef.current?.(clampSize(latest.current.width, latest.current.minWidth, Number.POSITIVE_INFINITY, bounds.width));
    }
    if (latest.current.height != null) {
      emitHeightRef.current?.(clampSize(latest.current.height, latest.current.minHeight, Number.POSITIVE_INFINITY, bounds.height));
    }
    if (!latest.current.position) {
      return;
    }
    const next = clampPosition(latest.current.position.x, latest.current.position.y, 'sync');
    if (next && !samePosition(latest.current.position, next)) {
      emitPositionRef.current?.(next);
    }
  };

  function reset() {
    setIsResetting(true);
    emitPositionRef.current?.(null);
    emitWidthRef.current?.(null);
    emitHeightRef.current?.(null);
    onReset?.();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsResetting(false);
      });
    });
  }

  function onDblclick(event: MouseEvent<HTMLDivElement>) {
    if (!resettable || isIgnored(event.target) || !matchesHandle(event.target)) {
      return;
    }
    event.preventDefault();
    reset();
  }

  const rootStyle: CSSProperties = {
    ...style,
    '--rk-drag-bottom': `${bottomGap}px`,
    ...(width != null
      ? {
        width: `${width}px`,
        minWidth: '0',
        maxWidth: `calc(100% - ${padding * 2}px)`,
      }
      : {}),
    ...(height != null
      ? {
        height: `${height}px`,
        minHeight: '0',
        maxHeight: `calc(100% - ${padding * 2}px)`,
      }
      : {}),
    ...(position
      ? {
        left: `${position.x}px`,
        top: position.pinnedToBottom && !isDragging ? 'auto' : `${position.y}px`,
        bottom: position.pinnedToBottom ? `${position.bottomOffset ?? padding}px` : 'auto',
      }
      : {}),
  } as CSSProperties;

  const interactionRef = useRef(onInteractionChange);
  interactionRef.current = onInteractionChange;
  useEffect(() => {
    interactionRef.current?.({ isDragging, isResizing });
  }, [isDragging, isResizing]);

  function onWindowResize() {
    if (!isDragging && !isResizing) {
      syncRef.current();
    }
  }

  // Resolve the boundary and keep the placement clamped while anything resizes.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return undefined;
    }
    if (isWindowBoundary) {
      boundaryRef.current = null;
      window.addEventListener('resize', onWindowResize);
    } else {
      boundaryRef.current = (boundary ? root.closest<HTMLElement>(boundary) : null)
        ?? root.parentElement
        ?? null;
    }
    const resolvedBoundary = boundaryRef.current;
    bottomGapRef.current = padding;
    setBottomGap(padding);
    const observer = new ResizeObserver(() => {
      if (!isDragging && !isResizing) {
        syncRef.current();
      }
    });
    observer.observe(root);
    if (resolvedBoundary) {
      observer.observe(resolvedBoundary);
      const avoided = avoid ? resolvedBoundary.querySelector<HTMLElement>(avoid) : null;
      if (avoided) {
        observer.observe(avoided);
      }
    }
    requestAnimationFrame(() => syncRef.current());
    return () => {
      observer.disconnect();
      if (isWindowBoundary) {
        window.removeEventListener('resize', onWindowResize);
      }
    };
    // Re-resolve only when the selectors change; values are read via refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundary, avoid, padding, isWindowBoundary]);

  return (
    <div
      ref={rootRef}
      className={[
        'rk-drag-container',
        !position ? 'is-centered' : '',
        isWindowBoundary ? 'is-window' : '',
        draggable && !handle ? 'is-draggable' : '',
        isDragging ? 'is-dragging' : '',
        isResizing ? 'is-resizing' : '',
        isResetting ? 'is-resetting' : '',
        className ?? '',
      ].filter(Boolean).join(' ')}
      style={rootStyle}
      onDoubleClick={onDblclick}
      onPointerDown={onPointerDown}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {children}
      {resizable
        ? edgeList.map(edge => (
          <span
            key={edge}
            className={`rk-drag-container-resize rk-drag-container-resize-${edge}`}
            data-dir={edge}
            role="separator"
            aria-orientation={isVerticalEdge(edge) ? 'vertical' : 'horizontal'}
          />
        ))
        : null}
    </div>
  );
}

export default TUIDragContainer;
