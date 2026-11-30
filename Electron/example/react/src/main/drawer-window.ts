interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface DrawerWindow {
  getBounds: () => Rectangle;
  setBounds: (bounds: Rectangle) => void;
  isMaximized: () => boolean;
  isFullScreen: () => boolean;
}

const SIDE_PANEL_WIDTH = 340;
const SIDE_PANEL_GAP = 8;
const SIDE_PANEL_EXTRA_WIDTH = SIDE_PANEL_WIDTH + SIDE_PANEL_GAP;

export class DrawerWindowController {
  private savedBounds: Rectangle | undefined;
  private expandedWidth = 0;

  constructor(
    private readonly win: DrawerWindow,
    private readonly getWorkArea: (bounds: Rectangle) => Rectangle,
  ) {}

  setOpen(isOpen: boolean): void {
    if (isOpen) {
      this.expand();
      return;
    }
    this.restore();
  }

  private expand(): void {
    if (this.savedBounds || this.win.isMaximized() || this.win.isFullScreen()) {
      return;
    }
    const bounds = this.win.getBounds();
    const workArea = this.getWorkArea(bounds);
    const expandedWidth = bounds.width + SIDE_PANEL_EXTRA_WIDTH;
    if (bounds.x + expandedWidth > workArea.x + workArea.width) {
      return;
    }
    this.win.setBounds({ ...bounds, width: expandedWidth });
    this.savedBounds = bounds;
    this.expandedWidth = expandedWidth;
  }

  private restore(): void {
    if (!this.savedBounds) {
      return;
    }
    const originalBounds = this.savedBounds;
    this.savedBounds = undefined;
    if (this.win.getBounds().width === this.expandedWidth) {
      this.win.setBounds(originalBounds);
    }
  }
}
