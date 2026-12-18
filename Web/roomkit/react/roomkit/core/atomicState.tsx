import { useLayoutEffect } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import {
  LoginStatus,
  useLoginState,
  useRoomParticipantState,
  useRoomState,
} from 'tuikit-atomicx-react/room';
import type { RoomInfo, RoomParticipantRole } from 'tuikit-atomicx-react/room';

export interface AtomicStateMirror {
  readonly currentRoomId: string | undefined;
  readonly currentRoom: RoomInfo | null;
  readonly loginStatus: LoginStatus;
  readonly loginUserId: string | undefined;
  /** Undefined until the local participant is fetched, which happens after the join resolves. */
  readonly localParticipantRole: RoomParticipantRole | undefined;
  /** Fires after any mirrored value changes. */
  subscribe: (listener: () => void) => () => void;
}

let roomStateRef: { currentRoom: RoomInfo | null } | null = null;
let loginSnapshot: { loginStatus: LoginStatus; loginUserId: string | undefined } = {
  loginStatus: LoginStatus.UNKNOWN,
  loginUserId: undefined,
};
let lastRoomId: string | undefined;
let localRoleSnapshot: RoomParticipantRole | undefined;
const mirrorListeners = new Set<() => void>();
let bridgeRoot: Root | undefined;

function notifyMirror(): void {
  [...mirrorListeners].forEach(listener => listener());
}

function AtomicStateBridge() {
  const roomState = useRoomState();
  const { loginStatus, loginUserInfo } = useLoginState();
  const { localParticipant } = useRoomParticipantState();
  const roomId = roomState.currentRoom?.roomId;
  const loginUserId = loginUserInfo?.userId;
  const localRole = localParticipant?.role;

  useLayoutEffect(() => {
    roomStateRef = roomState;
    const changed = loginSnapshot.loginStatus !== loginStatus
      || loginSnapshot.loginUserId !== loginUserId
      || lastRoomId !== roomId
      || localRoleSnapshot !== localRole;
    loginSnapshot = { loginStatus, loginUserId };
    lastRoomId = roomId;
    localRoleSnapshot = localRole;
    if (changed) {
      notifyMirror();
    }
  }, [loginStatus, loginUserId, roomId, localRole]);

  return null;
}

function ensureBridge(): void {
  if (bridgeRoot) {
    return;
  }
  bridgeRoot = createRoot(document.createElement('div'));
  flushSync(() => bridgeRoot?.render(<AtomicStateBridge />));
}

export function releaseAtomicState() {
  bridgeRoot?.unmount();
  bridgeRoot = undefined;
  roomStateRef = null;
  lastRoomId = undefined;
  localRoleSnapshot = undefined;
  loginSnapshot = { loginStatus: LoginStatus.UNKNOWN, loginUserId: undefined };
}

export const atomicState: AtomicStateMirror = {
  get currentRoomId() {
    ensureBridge();
    return roomStateRef?.currentRoom?.roomId;
  },
  get currentRoom() {
    ensureBridge();
    return roomStateRef?.currentRoom ?? null;
  },
  get loginStatus() {
    ensureBridge();
    return loginSnapshot.loginStatus;
  },
  get loginUserId() {
    ensureBridge();
    return loginSnapshot.loginUserId;
  },
  get localParticipantRole() {
    ensureBridge();
    return localRoleSnapshot;
  },
  subscribe(listener: () => void) {
    ensureBridge();
    mirrorListeners.add(listener);
    return () => {
      mirrorListeners.delete(listener);
    };
  },
};
