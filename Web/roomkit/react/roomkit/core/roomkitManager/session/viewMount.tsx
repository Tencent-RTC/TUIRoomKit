import { Suspense } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { KickedOutOfRoomReason } from 'tuikit-atomicx-react/room';
import { TUIMessageBox, i18n } from '../../../base';
import { RoomEntryContext } from './roomEntryState';
import type { RoomEntryKind } from './roomEntryState';
import { RoomKitScene } from '../types';
import type { MountOptions, RoomKitContainer, RoomKitScheduleOptions, SceneViews } from '../types';

/** Session-exit alerts outlive the conference tree. */
const EXIT_NOTICE_TARGET = 'body';

const OVERLAY_RADIUS = '12px';
const OVERLAY_SHADOW = '0 0 0 0.5px color-mix(in srgb, black 24%, transparent), 0 24px 64px -12px color-mix(in srgb, black 45%, transparent)';

/**
 * i18n key of the notice for each kick reason. A scene rewords these in its i18n
 * namespace, so core never needs to know which scenes exist.
 */
const KICKED_OUT_NOTICE_KEYS: Partial<Record<KickedOutOfRoomReason, string>> = {
  [KickedOutOfRoomReason.KickedByAdmin]: 'RoomNotifications.KickedByAdmin',
  [KickedOutOfRoomReason.ReplacedByAnotherDevice]: 'RoomNotifications.ReplacedByAnotherDevice',
  [KickedOutOfRoomReason.KickedByServer]: 'RoomNotifications.KickedByServer',
  [KickedOutOfRoomReason.ConnectionTimeout]: 'RoomNotifications.ConnectionTimeout',
  [KickedOutOfRoomReason.InvalidStatusOnReconnect]: 'RoomNotifications.InvalidStatusOnReconnect',
  [KickedOutOfRoomReason.RoomLimitExceeded]: 'RoomNotifications.RoomLimitExceeded',
};
const DEFAULT_KICKED_OUT_NOTICE_KEY = 'RoomNotifications.DefaultKickedOut';

interface RoomKitViews {
  scenes: SceneViews;
  schedule: ComponentType<RoomKitScheduleOptions & { roomId: string; onClosed: () => void }>;
}

let views: RoomKitViews | undefined;

export function registerViews(components: RoomKitViews): void {
  views = components;
}

function getViews(): RoomKitViews {
  if (!views) {
    throw new Error('[RoomKitManager] Views are not registered. Import RoomKitManager from the package entry.');
  }
  return views;
}

function createViewHost() {
  let mountedView: { root: Root; host: HTMLElement; restoreScroll?: () => void } | undefined;

  function unmount() {
    const viewToUnmount = mountedView;
    if (!viewToUnmount) {
      return;
    }
    mountedView = undefined;
    try {
      viewToUnmount.root.unmount();
    } finally {
      viewToUnmount.host.remove();
      viewToUnmount.restoreScroll?.();
    }
  }

  function mount(content: ReactNode, host: HTMLElement, target: HTMLElement, isFullscreen = false) {
    unmount();
    if (target === document.body) {
      const { style } = host;
      style.zIndex = String(getNextZIndex());
    }
    target.appendChild(host);
    const root = createRoot(host);
    mountedView = { root, host };
    try {
      if (isFullscreen) {
        mountedView.restoreScroll = lockPageScroll();
      }
      flushSync(() => root.render(content));
    } catch (error) {
      unmount();
      throw error;
    }
  }

  return {
    mount,
    unmount,
    get isMounted() {
      return mountedView !== undefined;
    },
  };
}

export function createSceneMount() {
  const view = createViewHost();
  let scene = RoomKitScene.conference;

  function mount(options: MountOptions) {
    const { container } = options;
    scene = options.scene;
    const host = createSceneHostElement(container);
    const isOverlay = container.appendTo === document.body;
    const isFullscreen = isOverlay && isFullSize(container.width) && isFullSize(container.height);
    if (isOverlay) {
      applySceneOverlayStyle(host, isFullscreen);
    }
    const SceneView = getViews().scenes[scene];
    view.mount(
      <RoomEntryContext.Provider value={options.entryState}>
        <Suspense fallback={null}>
          <SceneView roomName={options.roomId} />
        </Suspense>
      </RoomEntryContext.Provider>,
      host,
      container.appendTo,
      isFullscreen,
    );
  }

  // Exit notices outlive the view, so resolve their copy in the last mounted scene.
  function showRoomNotice(titleKey: string, messageKey: string) {
    const t = i18n.getFixedT(null, scene);
    TUIMessageBox.alert({
      title: t(titleKey),
      message: t(messageKey),
      closable: false,
      appendTo: EXIT_NOTICE_TARGET,
    });
  }

  return {
    mount,
    unmount: view.unmount,
    notifyEnterFailed(kind: RoomEntryKind, messageKey: string) {
      if (!view.isMounted) {
        return;
      }
      showRoomNotice(kind === 'createAndJoin' ? 'RoomEntry.CreateFailed' : 'RoomEntry.JoinFailed', messageKey);
    },
    notifyKickedOut(reason: KickedOutOfRoomReason) {
      showRoomNotice('Room.Notify', KICKED_OUT_NOTICE_KEYS[reason] ?? DEFAULT_KICKED_OUT_NOTICE_KEY);
    },
    notifyRoomEnded() {
      showRoomNotice('Room.Notify', 'Room.RoomEnded');
    },
  };
}

export function createScheduleMount() {
  const view = createViewHost();

  function mount(options: RoomKitScheduleOptions & { roomId: string }) {
    const ScheduleView = getViews().schedule;
    const host = createScheduleOverlay();
    const onClosed = () => queueMicrotask(() => {
      if (host.isConnected) {
        view.unmount();
      }
    });
    view.mount(<ScheduleView {...options} onClosed={onClosed} />, host, document.body);
  }

  return { mount, unmount: view.unmount };
}

function isFullSize(value: number | string | undefined): boolean {
  if (value === undefined) {
    return true;
  }
  if (typeof value === 'number') {
    return false;
  }
  const normalized = value.trim().toLowerCase();
  return normalized === '100%' || normalized === '100vw' || normalized === '100vh';
}

/** Freeze the host page while a fullscreen overlay covers the viewport. */
function lockPageScroll(): () => void {
  const html = document.documentElement;
  const { body } = document;
  const previous = {
    htmlOverflow: html.style.overflow,
    bodyOverflow: body.style.overflow,
    htmlOverscroll: html.style.overscrollBehavior,
  };
  html.style.overflow = 'hidden';
  body.style.overflow = 'hidden';
  html.style.overscrollBehavior = 'none';
  return () => {
    html.style.overflow = previous.htmlOverflow;
    body.style.overflow = previous.bodyOverflow;
    html.style.overscrollBehavior = previous.htmlOverscroll;
  };
}

function formatCssSize(value: number | string | undefined): string {
  return typeof value === 'number' ? `${value}px` : value ?? '100%';
}

function createSceneHostElement(container: RoomKitContainer): HTMLElement {
  const host = document.createElement('div');
  host.setAttribute('data-roomkit-host', '');
  host.style.cssText = 'position:relative;overflow:hidden;box-sizing:border-box;';
  host.style.width = formatCssSize(container.width);
  host.style.height = formatCssSize(container.height);
  return host;
}

/** Mounting the host on `body` turns it into a viewport overlay. */
function applySceneOverlayStyle(host: HTMLElement, isFullscreen: boolean): void {
  const { style } = host;
  host.setAttribute('data-roomkit-overlay', '');
  style.position = 'fixed';
  style.inset = '0';
  style.margin = 'auto';
  // Keep wheel/touch overscroll from chaining to the host page.
  style.overscrollBehavior = 'contain';
  if (!isFullscreen) {
    style.borderRadius = OVERLAY_RADIUS;
    style.boxShadow = OVERLAY_SHADOW;
  }
}

function createScheduleOverlay(): HTMLElement {
  const host = document.createElement('div');
  host.setAttribute('data-roomkit-schedule', '');
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;';
  return host;
}

const MAX_Z_INDEX = 2147483647;

/** Overlays mounted on `body` stack above everything the host page already shows. */
function getNextZIndex(): number {
  let highest = 0;
  document.querySelectorAll('*').forEach((element) => {
    const zIndex = Number.parseInt(window.getComputedStyle(element).zIndex, 10);
    if (Number.isFinite(zIndex)) {
      highest = Math.max(highest, zIndex);
    }
  });
  return Math.min(highest + 1, MAX_Z_INDEX);
}
