<template>
  <div
    ref="rootRef"
    class="rk-drag-container"
    :class="{
      'is-centered': !position,
      'is-window': isWindowBoundary(),
      'is-draggable': draggable && !handle,
      'is-dragging': isDragging,
      'is-resizing': isResizing,
      'is-resetting': isResetting,
    }"
    :style="rootStyle"
    @dblclick="onDblclick"
  >
    <slot />
    <template v-if="resizable">
      <span
        v-for="edge in edges"
        :key="edge"
        class="rk-drag-container-resize"
        :class="`rk-drag-container-resize-${edge}`"
        :data-dir="edge"
        role="separator"
        :aria-orientation="isVerticalEdge(edge) ? 'vertical' : 'horizontal'"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { clampBox, useDrag } from '../../headless/useDrag';
import type { DragContainerEdge, DragContainerPosition } from './types';

defineOptions({ name: 'TUIDragContainer' });

const PIN_BOTTOM_EPSILON = 0.5;
const RESIZE_HANDLE_SELECTOR = '.rk-drag-container-resize';

const props = withDefaults(defineProps<{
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
  /** Double click restores the default placement and width. */
  resettable?: boolean;
  /** Pointer targets matching this selector never start a drag or a reset. */
  ignore?: string;
  /** Pointer targets must match this selector to start a drag; empty drags the whole container. */
  handle?: string;
  /** Reaching the boundary bottom keeps the container glued to it. */
  pinnable?: boolean;
}>(), {
  boundary: '',
  avoid: '',
  padding: 16,
  minWidth: 0,
  minHeight: 0,
  draggable: true,
  resizable: true,
  edges: () => ['left', 'right'],
  resettable: true,
  ignore: 'button, a, input, textarea, select, [data-drag-ignore]',
  handle: '',
  pinnable: true,
});

/** `null` keeps the default bottom-centered placement. */
const position = defineModel<DragContainerPosition | null>('position', { default: null });
/** `null` keeps the width from CSS. */
const width = defineModel<number | null>('width', { default: null });
/** `null` keeps the height from CSS, so the box grows with its content. */
const height = defineModel<number | null>('height', { default: null });

const emit = defineEmits<{
  reset: [];
}>();

const rootRef = ref<HTMLElement>();
const boundaryRef = ref<HTMLElement>();
const bottomGap = ref(props.padding);
const isResetting = ref(false);
let dragOrigin = { x: 0, y: 0 };
let resizeOrigin = { width: 0, height: 0, x: 0, y: 0 };
let activeEdge: DragContainerEdge | null = null;

function isWindowBoundary() {
  return props.boundary === 'window';
}

function isVerticalEdge(edge: DragContainerEdge) {
  return edge.includes('left') || edge.includes('right');
}

function isIgnored(target: EventTarget | null): boolean {
  const selector = [props.ignore, RESIZE_HANDLE_SELECTOR].filter(Boolean).join(', ');
  return target instanceof Element && Boolean(target.closest(selector));
}

/** Viewport geometry of the boundary; the window acts as the boundary for fixed containers. */
function boundaryRect(): { left: number; top: number; width: number; height: number } | null {
  if (isWindowBoundary()) {
    return { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  }
  const boundary = boundaryRef.value;
  if (!boundary) {
    return null;
  }
  const rect = boundary.getBoundingClientRect();
  return { left: rect.left, top: rect.top, width: boundary.clientWidth, height: boundary.clientHeight };
}

function offsetIn(rect: { left: number; top: number }, element: HTMLElement) {
  const box = element.getBoundingClientRect();
  return { x: box.left - rect.left, y: box.top - rect.top };
}

function avoidInset(boundary: HTMLElement): number {
  const avoided = props.avoid ? boundary.querySelector<HTMLElement>(props.avoid) : null;
  if (!avoided) {
    return 0;
  }
  return Math.max(0, boundary.getBoundingClientRect().bottom - avoided.getBoundingClientRect().top);
}

function measureGaps(boundary: HTMLElement | null) {
  const bottom = props.padding + (boundary ? avoidInset(boundary) : 0);
  bottomGap.value = Math.max(bottomGap.value, bottom);
  return { top: props.padding, bottom };
}

/** The area the container may occupy, inset by the gaps, in boundary coordinates. */
function paddedBounds(
  rect: { width: number; height: number },
  gaps: { top: number; bottom: number },
) {
  return {
    x: props.padding,
    y: gaps.top,
    width: Math.max(0, rect.width - props.padding * 2),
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
  const root = rootRef.value;
  const rect = boundaryRect();
  if (!rect || !root) {
    return null;
  }
  const gaps = measureGaps(isWindowBoundary() ? null : boundaryRef.value);
  const bounds = paddedBounds(rect, gaps);
  const clamped = clampBox(x, y, root.offsetWidth, root.offsetHeight, bounds);
  if (!props.pinnable) {
    return { x: clamped.x, y: clamped.y, pinnedToBottom: false };
  }
  const reachedBottom = clamped.y >= bounds.y + Math.max(0, bounds.height - root.offsetHeight) - PIN_BOTTOM_EPSILON;
  const keepPin = source === 'sync' && Boolean(position.value?.pinnedToBottom);
  if (!reachedBottom && !keepPin) {
    return { x: clamped.x, y: clamped.y, pinnedToBottom: false };
  }
  const bottomOffset = source === 'drag' ? gaps.bottom : Math.max(position.value?.bottomOffset ?? gaps.bottom, gaps.bottom);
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
  return !props.handle || (target instanceof Element && Boolean(target.closest(props.handle)));
}

const { isDragging } = useDrag(rootRef, {
  handle: event => props.draggable
    && Boolean(boundaryRect())
    && !isIgnored(event.target)
    && matchesHandle(event.target),
  onStart: () => {
    const rect = boundaryRect();
    if (rect && rootRef.value) {
      dragOrigin = position.value ?? offsetIn(rect, rootRef.value);
    }
  },
  onDrag: ({ dx, dy }) => {
    position.value = clampPosition(dragOrigin.x + dx, dragOrigin.y + dy, 'drag') ?? position.value;
  },
  onEnd: (moved) => {
    if (moved && position.value) {
      position.value = clampPosition(position.value.x, position.value.y, 'drag') ?? position.value;
    }
  },
});

const { isDragging: isResizing } = useDrag(rootRef, {
  handle: (event) => {
    if (!props.resizable) {
      return false;
    }
    const handleEl = event.target instanceof Element ? event.target.closest(RESIZE_HANDLE_SELECTOR) : null;
    activeEdge = (handleEl?.getAttribute('data-dir') as DragContainerEdge | null) ?? null;
    return Boolean(activeEdge) && Boolean(boundaryRect());
  },
  onStart: () => {
    const rect = boundaryRect();
    const root = rootRef.value;
    if (rect && root) {
      const offset = offsetIn(rect, root);
      resizeOrigin = { width: root.offsetWidth, height: root.offsetHeight, x: offset.x, y: offset.y };
    }
  },
  onDrag: ({ dx, dy }) => {
    if (activeEdge) {
      resizeBy(activeEdge, dx, dy);
    }
  },
  onEnd: () => {
    void nextTick(sync);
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
  const gaps = measureGaps(isWindowBoundary() ? null : boundaryRef.value);
  const bounds = paddedBounds(rect, gaps);
  const { width: startWidth, height: startHeight, x: startX, y: startY } = resizeOrigin;
  if (!position.value) {
    if (isVerticalEdge(edge)) {
      width.value = clampSize(startWidth + (edge.includes('left') ? -dx : dx) * 2, props.minWidth, Number.POSITIVE_INFINITY, bounds.width);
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
  w = clampSize(w, props.minWidth, maxW, bounds.width);
  h = clampSize(h, props.minHeight, maxH, bounds.height);
  width.value = w;
  if (vertical || height.value != null) {
    height.value = h;
  }
  const current = position.value;
  position.value = {
    x: edge.includes('left') ? right - w : startX,
    y: edge.includes('top') ? bottom - h : startY,
    pinnedToBottom: current.pinnedToBottom,
    bottomOffset: current.bottomOffset,
  };
}

/** Re-clamps after the boundary, the container, or the avoided element changes size. */
function sync() {
  const root = rootRef.value;
  const rect = boundaryRect();
  if (!rect || !root) {
    return;
  }
  const bounds = paddedBounds(rect, measureGaps(isWindowBoundary() ? null : boundaryRef.value));
  if (width.value != null) {
    width.value = clampSize(width.value, props.minWidth, Number.POSITIVE_INFINITY, bounds.width);
  }
  if (height.value != null) {
    height.value = clampSize(height.value, props.minHeight, Number.POSITIVE_INFINITY, bounds.height);
  }
  if (!position.value) {
    return;
  }
  const next = clampPosition(position.value.x, position.value.y, 'sync');
  if (next && !samePosition(position.value, next)) {
    position.value = next;
  }
}

function reset() {
  isResetting.value = true;
  position.value = null;
  width.value = null;
  height.value = null;
  emit('reset');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      isResetting.value = false;
    });
  });
}

function onDblclick(event: MouseEvent) {
  if (!props.resettable || isIgnored(event.target) || !matchesHandle(event.target)) {
    return;
  }
  event.preventDefault();
  reset();
}

const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = { '--rk-drag-bottom': `${bottomGap.value}px` };
  if (width.value != null) {
    style.width = `${width.value}px`;
    style.minWidth = '0';
    style.maxWidth = `calc(100% - ${props.padding * 2}px)`;
  }
  if (height.value != null) {
    style.height = `${height.value}px`;
    style.minHeight = '0';
    style.maxHeight = `calc(100% - ${props.padding * 2}px)`;
  }
  const current = position.value;
  if (current) {
    style.left = `${current.x}px`;
    const pinned = current.pinnedToBottom && !isDragging.value;
    style.top = pinned ? 'auto' : `${current.y}px`;
    style.bottom = pinned ? `${current.bottomOffset ?? props.padding}px` : 'auto';
  }
  return style;
});

function onWindowResize() {
  if (!isDragging.value && !isResizing.value) {
    sync();
  }
}

watch(
  [boundaryRef, rootRef],
  ([boundary, root], _previous, onCleanup) => {
    if (!root) {
      return;
    }
    bottomGap.value = props.padding;
    const observer = new ResizeObserver(() => {
      if (!isDragging.value && !isResizing.value) {
        sync();
      }
    });
    observer.observe(root);
    if (boundary) {
      observer.observe(boundary);
      const avoided = props.avoid ? boundary.querySelector<HTMLElement>(props.avoid) : null;
      if (avoided) {
        observer.observe(avoided);
      }
    }
    onCleanup(() => observer.disconnect());
  },
  { flush: 'post' },
);

onMounted(async () => {
  const root = rootRef.value;
  if (isWindowBoundary()) {
    boundaryRef.value = undefined;
    window.addEventListener('resize', onWindowResize);
  } else {
    boundaryRef.value = (props.boundary ? root?.closest<HTMLElement>(props.boundary) : null)
      ?? root?.parentElement
      ?? undefined;
  }
  await nextTick();
  sync();
});

onBeforeUnmount(() => {
  if (isWindowBoundary()) {
    window.removeEventListener('resize', onWindowResize);
  }
});

defineExpose({ isDragging, isResizing, sync, reset });
</script>

<style scoped lang="scss">
.rk-drag-container {
  position: absolute;
  bottom: var(--rk-drag-bottom);
  box-sizing: border-box;
}

.rk-drag-container.is-window {
  position: fixed;
}

.rk-drag-container.is-draggable {
  touch-action: none;
  cursor: grab;
}

.rk-drag-container.is-centered {
  left: 50%;
  transform: translateX(-50%);
}

.rk-drag-container.is-dragging {
  cursor: grabbing;
  transition: none;
}

.rk-drag-container.is-resizing {
  user-select: none;
  transition: none;
}

.rk-drag-container.is-resetting {
  transition: none;
}

.rk-drag-container-resize {
  position: absolute;
  z-index: 2;
  touch-action: none;
}

.rk-drag-container-resize-left,
.rk-drag-container-resize-right {
  top: 8px;
  bottom: 8px;
  width: 8px;
  cursor: ew-resize;
}

.rk-drag-container-resize-left {
  left: 0;
}

.rk-drag-container-resize-right {
  right: 0;
}

.rk-drag-container-resize-top,
.rk-drag-container-resize-bottom {
  right: 8px;
  left: 8px;
  height: 8px;
  cursor: ns-resize;
}

.rk-drag-container-resize-top {
  top: 0;
}

.rk-drag-container-resize-bottom {
  bottom: 0;
}

.rk-drag-container-resize-top-left,
.rk-drag-container-resize-top-right,
.rk-drag-container-resize-bottom-left,
.rk-drag-container-resize-bottom-right {
  width: 10px;
  height: 10px;
}

.rk-drag-container-resize-top-left {
  top: 0;
  left: 0;
  cursor: nwse-resize;
}

.rk-drag-container-resize-top-right {
  top: 0;
  right: 0;
  cursor: nesw-resize;
}

.rk-drag-container-resize-bottom-left {
  bottom: 0;
  left: 0;
  cursor: nesw-resize;
}

.rk-drag-container-resize-bottom-right {
  right: 0;
  bottom: 0;
  cursor: nwse-resize;
}
</style>
