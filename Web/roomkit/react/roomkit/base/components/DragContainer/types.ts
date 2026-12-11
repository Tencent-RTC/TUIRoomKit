/** Offset of a drag container inside its boundary, in px. */
export interface DragContainerPosition {
  x: number;
  y: number;
  /** Kept after remount so a bottom-pinned container keeps growing upward. */
  pinnedToBottom?: boolean;
  /** Sticky gap from the boundary bottom; not reduced when the avoided element hides. */
  bottomOffset?: number;
}

/** Edges of the container that offer a resize handle. */
export type DragContainerEdge = 'left' | 'right' | 'top' | 'bottom'
  | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
