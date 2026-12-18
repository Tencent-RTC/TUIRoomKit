import { stopFollowingSystemTheme, t } from '../../base';
import { useRoomKitState } from '../useRoomKitState';
import { validateParameters } from './validation';
import { createRoomSession } from './session/RoomSession';
import { applyUIConfig } from './uiConfig';
import type {
  CoursewareItem,
  RoomKitContact,
  RoomKitCreateOptions,
  RoomKitCredentials,
  RoomKitEvent,
  RoomKitExitedPayload,
  RoomKitEventPayloads,
  RoomKitInterceptorAction,
  RoomKitInterceptorHandler,
  RoomKitJoinOptions,
  RoomKitScheduleOptions,
  RoomKitUIConfig,
  RoomSessionExit,
} from './types';

const roomKitState = useRoomKitState();

export const legacySessionListener = Symbol('RoomKitManager.legacySessionListener');
type RoomSession = ReturnType<typeof createRoomSession>;

export function createListeners<Payload>(name: string) {
  const listeners = new Set<(payload: Payload) => void>();
  const reportError = (error: unknown) => console.error(`[${name}] Listener failed:`, error);
  return {
    add(listener: (payload: Payload) => void) {
      listeners.add(listener);
    },
    remove(listener: (payload: Payload) => void) {
      listeners.delete(listener);
    },
    clear() {
      listeners.clear();
    },
    emit(payload: Payload) {
      for (const listener of [...listeners]) {
        try {
          Promise.resolve(listener(payload)).catch(reportError);
        } catch (error) {
          reportError(error);
        }
      }
    },
  };
}

/**
 * Hosts should use one API per SDK session. Both APIs operate on the same AtomicX account.
 */
export class RoomKitManager {
  private static instance?: RoomKitManager;
  private static readonly pendingDisposals = new Set<RoomSession>();

  private readonly roomSession: RoomSession;
  private readonly roomExitCallbacks = createListeners<RoomKitExitedPayload>('RoomKitManager.onRoomExited');
  [legacySessionListener]?: (event: RoomSessionExit | { disposed: true }) => void;

  private constructor(private readonly credentials: RoomKitCredentials, previousCleanup: Promise<void>) {
    this.roomSession = createRoomSession({
      credentials,
      previousCleanup,
      onExit: (exit) => {
        if ('reason' in exit) {
          this.roomExitCallbacks.emit({ roomId: exit.roomId, reason: exit.reason });
        }
        this[legacySessionListener]?.(exit);
      },
    });
  }

  @validateParameters('getInstance')
  static getInstance(credentials: RoomKitCredentials): RoomKitManager {
    const current = this.instance;
    const { sdkAppId, userId } = credentials;
    if (current && current.credentials.sdkAppId === sdkAppId && current.credentials.userId === userId) {
      Object.assign(current.credentials, credentials);
      return current;
    }

    const previousCleanup = this.disposeInstance();
    this.instance = new RoomKitManager({ ...credentials }, previousCleanup);
    return this.instance;
  }

  @validateParameters('destroyInstance')
  static async destroyInstance(): Promise<void> {
    stopFollowingSystemTheme();
    await this.disposeInstance();
  }

  private static async disposeInstance(): Promise<void> {
    const current = this.instance;
    if (current) {
      this.instance = undefined;
      this.pendingDisposals.add(current.roomSession);
      current[legacySessionListener]?.({ disposed: true });
      current[legacySessionListener] = undefined;
      current.roomExitCallbacks.clear();
      roomKitState.reset();
    }

    await Promise.all([...this.pendingDisposals].map(async (session) => {
      await session.dispose();
      this.pendingDisposals.delete(session);
    }));
  }

  @validateParameters('createAndJoin')
  createAndJoin(roomId: string, options: RoomKitCreateOptions): Promise<void> {
    return this.roomSession.createAndJoin(roomId, options);
  }

  @validateParameters('join')
  join(roomId: string, options: RoomKitJoinOptions): Promise<void> {
    return this.roomSession.join(roomId, options);
  }

  /**
   * Signs in, then overlays the booking panel on `document.body`, prefilled with `defaultRoomName`,
   * and books under `roomId`. Resolves once the panel is shown.
   */
  @validateParameters('schedule')
  schedule(roomId: string, options?: RoomKitScheduleOptions): Promise<void> {
    return this.roomSession.schedule(roomId, options);
  }

  @validateParameters('leave')
  leave(): Promise<void> {
    return this.roomSession.leave();
  }

  @validateParameters('end')
  end(): Promise<void> {
    return this.roomSession.end();
  }

  @validateParameters('setUIConfig')
  setUIConfig(options: RoomKitUIConfig): void {
    this.assertActive('setUIConfig');
    applyUIConfig(options);
  }

  @validateParameters('setContactList')
  setContactList(provider: RoomKitContact[] | (() => Promise<RoomKitContact[]>)): void {
    this.assertActive('setContactList');
    roomKitState.setContactList(provider);
  }

  @validateParameters('setCoursewareList')
  setCoursewareList(coursewareList: CoursewareItem[]): void {
    this.assertActive('setCoursewareList');
    roomKitState.setCoursewareList(coursewareList);
  }

  @validateParameters('subscribeEvent')
  subscribeEvent<K extends RoomKitEvent>(_event: K, callback: RoomKitEventPayloads[K]): void {
    this.assertActive('subscribeEvent');
    this.roomExitCallbacks.add(callback);
  }

  @validateParameters('unsubscribeEvent')
  unsubscribeEvent<K extends RoomKitEvent>(_event: K, callback: RoomKitEventPayloads[K]): void {
    this.assertActive('unsubscribeEvent');
    this.roomExitCallbacks.remove(callback);
  }

  /** While any interceptor is registered, it replaces the built-in confirmation for that action. */
  @validateParameters('onWill')
  onWill(action: RoomKitInterceptorAction, handler: RoomKitInterceptorHandler): () => void {
    this.assertActive('onWill');
    return roomKitState.addInterceptor(action, handler);
  }

  private assertActive(api: string): void {
    if (RoomKitManager.instance !== this) {
      throw new Error(`[RoomKitManager.${api}] ${t('RoomKitDeveloper.Disposed')}`);
    }
  }
}
