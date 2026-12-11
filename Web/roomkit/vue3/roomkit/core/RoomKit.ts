import { nextTick, watch } from 'vue';
import {
  LoginEvent,
  LoginStatus,
  RoomEvent as AtomicRoomEvent,
  RoomParticipantEvent,
  useLoginState,
  useRoomParticipantState,
  useRoomState,
} from 'tuikit-atomicx-vue3/room';
import type { KickedOutOfRoomReason } from 'tuikit-atomicx-vue3/room';
import { setUIConfig as applyUIConfig, t } from '../base';
import type { UIConfig } from '../base';
import { createEntryAbortError, isAbortError } from './abort';
import { addInterceptor } from './interceptors';
import { applyMediaPreference } from './mediaPreference';
import { roomEntry } from './session';
import { getRoomEntryFailureKey, isPasswordError, isWrongPasswordError, RoomCleanupError } from './session/roomEntryError';
import { setScreenSourceProvider } from './screenSourceProvider';
import { SceneViewMount, resolveMountTarget } from './mount';
import { dataReport, SCENE_METRICS_KEYS } from './report';
import { ExitReason, RoomScene } from './types';
import { validateParameters } from './validation';
import type {
  Credentials,
  CoursewareItem,
  CreateAndJoinOptions,
  ExitedPayload,
  InterceptorAction,
  InterceptorHandler,
  RoomKitEventMap,
  RoomKitJoinOptions,
  ScreenSourceProvider,
} from './types';
import type { RoomEntryKind } from './session';

interface RoomSession {
  roomId: string;
  controller: AbortController;
  unsubscribeParticipantExit?: () => void;
}

type EntryOptions = Pick<RoomKitJoinOptions, 'roomId' | 'container' | 'scene' | 'mediaPreference'>;

interface FinishSessionOptions {
  session?: RoomSession;
  reason?: ExitReason;
  error?: unknown;
}

export class RoomKit {
  private static instance: RoomKit | undefined;
  private static operationQueue: Promise<void> = Promise.resolve();
  private static readonly retiredInstances = new Set<RoomKit>();
  private static readonly LOGIN_WAIT_MS = 8000;

  private static enqueueOperation(operation: () => Promise<void>): Promise<void> {
    const operationResult = this.operationQueue.then(operation);
    this.operationQueue = operationResult.catch(() => {});
    return operationResult;
  }

  private static async disposeRetiredInstances(): Promise<void> {
    for (const instance of this.retiredInstances) {
      // Serial dispose: each instance may still hold SDK resources.
      // eslint-disable-next-line no-await-in-loop
      await instance.dispose();
      this.retiredInstances.delete(instance);
    }
  }

  private static retire(instance: RoomKit): void {
    // Retiring invalidates the outgoing singleton in place.
    // eslint-disable-next-line no-param-reassign
    instance.isRetired = true;
    instance.cancelPendingEntries();
    this.retiredInstances.add(instance);
  }

  private readonly exitHandlers = new Set<(payload: ExitedPayload) => void>();
  private readonly unsubscribes: Array<() => void> = [];
  private readonly sceneView = new SceneViewMount();
  private readonly pendingEntries = new Set<RoomSession>();
  private currentSession?: RoomSession;
  private isRetired = false;
  private isRoomExitSuppressed = false;
  private hasPendingRoomCleanup = false;

  private readonly credentials: Credentials;
  private readonly previousDisposal: Promise<void>;
  private coursewareList: CoursewareItem[] = [];

  private constructor(credentials: Credentials, previousDisposal: Promise<void>) {
    this.credentials = credentials;
    this.previousDisposal = previousDisposal;
    this.subscribeToExitEvents();
  }

  @validateParameters('getInstance')
  static getInstance(credentials: Credentials): RoomKit {
    const previous = this.instance;
    if (previous && previous.credentials.sdkAppId === credentials.sdkAppId && previous.credentials.userId === credentials.userId) {
      Object.assign(previous.credentials, credentials);
      return previous;
    }
    if (previous) {
      this.retire(previous);
    }
    // Keep the rejection observable by the new instance's APIs. Failed disposal
    // also stays in retiredInstances so destroyInstance can retry it.
    const previousDisposal = this.enqueueOperation(() => this.disposeRetiredInstances());
    this.instance = new RoomKit({ ...credentials }, previousDisposal);
    return this.instance;
  }

  @validateParameters('destroyInstance')
  static async destroyInstance(): Promise<void> {
    const { instance } = this;
    if (instance) {
      this.retire(instance);
      this.instance = undefined;
    }
    await this.enqueueOperation(() => this.disposeRetiredInstances());
  }

  @validateParameters('createAndJoin')
  createAndJoin(options: CreateAndJoinOptions): Promise<void> {
    // scene and mediaPreference are RoomKit options, not CreateRoomOptions fields.
    const { container, roomId, scene, mediaPreference, ...roomOptions } = options;
    return this.enter(
      'create',
      { roomId, container, scene, mediaPreference },
      () => useRoomState().createAndJoinRoom({ roomId, options: roomOptions }),
    );
  }

  @validateParameters('join')
  join(options: RoomKitJoinOptions): Promise<void> {
    const { roomId, container, password, scene, mediaPreference } = options;
    return this.enter(
      'join',
      { roomId, container, scene, mediaPreference },
      session => this.joinWithPasswordRetry(session, password),
    );
  }

  @validateParameters('leave')
  leave(): Promise<void> {
    this.cancelPendingEntries();
    return this.enqueue('leave', () => this.leaveCurrent());
  }

  @validateParameters('end')
  end(): Promise<void> {
    this.cancelPendingEntries();
    return this.enqueue('end', async () => {
      await this.ensureLogin();
      await this.withRoomExitSuppressed(async () => {
        await useRoomState().endRoom();
        this.hasPendingRoomCleanup = false;
        this.finishSession();
      });
    });
  }

  @validateParameters('setUIConfig')
  setUIConfig(options: UIConfig): void {
    this.assertUsable('setUIConfig');
    applyUIConfig(options);
  }

  @validateParameters('on')
  on<K extends keyof RoomKitEventMap>(event: K, handler: (payload: RoomKitEventMap[K]) => void): () => void {
    this.exitHandlers.add(handler);
    return () => this.off(event, handler);
  }

  @validateParameters('off')
  off<K extends keyof RoomKitEventMap>(_event: K, handler: (payload: RoomKitEventMap[K]) => void): void {
    this.exitHandlers.delete(handler);
  }

  /** While any interceptor is registered, it replaces the built-in confirmation for that action. */
  @validateParameters('onWill')
  onWill(action: InterceptorAction, handler: InterceptorHandler): () => void {
    this.assertUsable('onWill');
    const remove = addInterceptor(action, handler);
    this.unsubscribes.push(remove);
    return remove;
  }

  /** Injects the host's screen sources; null restores the browser's built-in picker flow. */
  @validateParameters('setScreenSourceProvider')
  setScreenSourceProvider(provider: ScreenSourceProvider | null): void {
    this.assertUsable('setScreenSourceProvider');
    setScreenSourceProvider(provider);
  }

  @validateParameters('setCoursewareList')
  setCoursewareList(coursewareList: CoursewareItem[]): void {
    this.assertUsable('setCoursewareList');
    this.coursewareList = [...coursewareList];
  }

  private assertUsable(api: string): void {
    if (!this.isRetired) {
      return;
    }
    const reason = t('RoomKitDeveloper.Disposed');
    const solution = t('RoomKitDeveloper.DisposedSolution');
    throw new Error(`[RoomKit.${api}] ${reason} ${solution}`);
  }

  private enqueue(api: string, operation: () => Promise<void>): Promise<void> {
    return RoomKit.enqueueOperation(async () => {
      this.assertUsable(api);
      await this.previousDisposal;
      this.assertUsable(api);
      await operation();
    });
  }

  private enter(
    kind: RoomEntryKind,
    options: EntryOptions,
    enterRoom: (session: RoomSession) => Promise<void>,
  ): Promise<void> {
    const mountTarget = resolveMountTarget(options.container.appendTo);
    const container = { ...options.container };
    const session: RoomSession = { roomId: options.roomId, controller: new AbortController() };
    const api = kind === 'create' ? 'createAndJoin' : 'join';
    this.pendingEntries.add(session);

    return this.enqueue(api, async () => {
      session.controller.signal.throwIfAborted();
      await this.leaveCurrent();
      session.controller.signal.throwIfAborted();
      this.currentSession = session;

      try {
        roomEntry.begin(kind, 'login');
        this.sceneView.mount({
          mountTarget,
          container,
          roomName: session.roomId,
          scene: options.scene,
          coursewareList: this.coursewareList,
        });
        await nextTick();
        this.assertCurrentSession(session);

        await this.ensureLogin(session.controller.signal);
        this.assertCurrentSession(session);
        roomEntry.setStep('profile');
        await this.syncSelfInfo();
        this.assertCurrentSession(session);

        roomEntry.setStep('joining');
        await enterRoom(session);
        this.assertCurrentSession(session);
        // Subscribe after the SDK room exists. useRoomParticipantState() constructs
        // CallEventManager, which treats undefined === undefined as "this room" and
        // would otherwise keep previous invitees in the process-wide pending map.
        session.unsubscribeParticipantExit = this.subscribeToParticipantExit(session);
        roomEntry.finish();
        dataReport.reportCount(SCENE_METRICS_KEYS[options.scene ?? RoomScene.Conference]);
        // The device check moved to the host's pre-join page, so the preference
        // from that page applies to every scene, education included.
        // Not awaited: a permission prompt must not hold the entry or the operation queue.
        void applyMediaPreference(options.mediaPreference, session.controller.signal);
      } catch (error) {
        throw await this.handleEnterFailure(session, error);
      }
    }).finally(() => this.pendingEntries.delete(session));
  }

  private async joinWithPasswordRetry(session: RoomSession, initialPassword?: string): Promise<void> {
    const { joinRoom } = useRoomState();
    let password = initialPassword;
    while (true) {
      this.assertCurrentSession(session);
      try {
        // Password retries must stay sequential against the same session.
        // eslint-disable-next-line no-await-in-loop
        await joinRoom({ roomId: session.roomId, password });
        return;
      } catch (error) {
        if (!isPasswordError(error)) {
          throw error;
        }
        this.assertCurrentSession(session);
        // eslint-disable-next-line no-await-in-loop
        password = await roomEntry.requestPassword(session.controller.signal, isWrongPasswordError(error));
      }
    }
  }

  /** Cancellation must bypass the SDK queue to release pending UI interactions. */
  private cancelPendingEntries(): void {
    this.pendingEntries.forEach(session => session.controller.abort());
  }

  private async handleEnterFailure(session: RoomSession, error: unknown): Promise<unknown> {
    // An exit event can close the view while the SDK join is still in flight.
    // The queue still belongs to this entry, so roll back any late SDK success.
    let failure = error;
    try {
      await this.rollbackRoom(session);
    } catch (cleanupError) {
      failure = new RoomCleanupError(error, cleanupError);
    }
    if (this.currentSession !== session) {
      return failure;
    }
    try {
      if (!isAbortError(failure) && this.sceneView.isMounted) {
        this.sceneView.notifyEnterFailed(
          roomEntry.kind.value,
          getRoomEntryFailureKey(failure, roomEntry.phase.value),
        );
      }
    } finally {
      this.finishSession({ session, reason: ExitReason.EnterFailed, error: failure });
    }
    return failure;
  }

  private async rollbackRoom(session: RoomSession): Promise<void> {
    if (useRoomState().currentRoom.value?.roomId === session.roomId) {
      await this.leaveSdkRoom();
    }
  }

  private assertCurrentSession(session: RoomSession): void {
    session.controller.signal.throwIfAborted();
    if (this.isRetired || this.currentSession !== session) {
      throw createEntryAbortError();
    }
  }

  private isLoggedIn(): boolean {
    const { loginStatus, loginUserInfo } = useLoginState();
    return loginStatus.value === LoginStatus.LOGINED && loginUserInfo.value?.userId === this.credentials.userId;
  }

  /**
   * Schedule refresh or the host app may already be signing in. A second
   * TUILogin.login() fails; wait for that in-flight result instead of
   * reporting it as an entry login failure.
   */
  private async ensureLogin(signal?: AbortSignal): Promise<void> {
    if (this.isLoggedIn()) {
      return;
    }
    try {
      await useLoginState().login(this.credentials);
    } catch (error) {
      if (this.isLoggedIn() || await this.waitForLogin(signal)) {
        return;
      }
      throw error;
    }
  }

  private waitForLogin(signal?: AbortSignal): Promise<boolean> {
    if (signal?.aborted) {
      return Promise.reject(createEntryAbortError());
    }
    return new Promise((resolve, reject) => {
      const stop = watch(() => this.isLoggedIn(), (isLoggedIn) => {
        if (isLoggedIn) {
          cleanup();
          resolve(true);
        }
      });
      const timer = setTimeout(() => {
        cleanup();
        resolve(false);
      }, RoomKit.LOGIN_WAIT_MS);
      const onAbort = () => {
        cleanup();
        reject(createEntryAbortError());
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      const cleanup = () => {
        stop();
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
      };
    });
  }

  private async syncSelfInfo(): Promise<void> {
    const { userName, avatarUrl } = this.credentials;
    if (userName !== undefined || avatarUrl !== undefined) {
      await useLoginState().setSelfInfo({
        ...(userName !== undefined ? { userName } : {}),
        ...(avatarUrl !== undefined ? { avatarUrl } : {}),
      });
    }
  }

  /** Clear the active flow before notifying callers, so reentrant/stale callbacks cannot finish it twice. */
  private finishSession({ session = this.currentSession, reason, error }: FinishSessionOptions = {}): void {
    if (!session || session !== this.currentSession) {
      return;
    }
    this.currentSession = undefined;
    session.controller.abort();
    session.unsubscribeParticipantExit?.();
    roomEntry.finish();
    this.sceneView.unmount();
    if (reason && !this.isRetired) {
      this.emitExited({
        roomId: session.roomId,
        reason,
        ...(error !== undefined ? { error } : {}),
        ...(this.hasPendingRoomCleanup ? { cleanupPending: true } : {}),
      });
    }
  }

  private async leaveCurrent(): Promise<void> {
    if (useRoomState().currentRoom.value?.roomId || this.hasPendingRoomCleanup) {
      await this.leaveSdkRoom();
    }
    this.finishSession();
  }

  private async leaveSdkRoom(): Promise<void> {
    this.hasPendingRoomCleanup = true;
    await this.withRoomExitSuppressed(() => useRoomState().leaveRoom());
    this.hasPendingRoomCleanup = false;
  }

  private async withRoomExitSuppressed(operation: () => Promise<void>): Promise<void> {
    this.isRoomExitSuppressed = true;
    try {
      await operation();
    } finally {
      this.isRoomExitSuppressed = false;
    }
  }

  /** Room exit events belong to the current session unless the kit itself is leaving the room. */
  private isRoomExitTracked(): boolean {
    return !this.isRetired && !this.isRoomExitSuppressed && this.currentSession !== undefined;
  }

  private subscribeToParticipantExit(session: RoomSession): () => void {
    const participantState = useRoomParticipantState();
    const onKickedFromRoom = ({ reason }: { reason: KickedOutOfRoomReason }) => {
      if (this.isRoomExitTracked() && this.currentSession === session) {
        this.sceneView.notifyKickedOut(reason);
        this.hasPendingRoomCleanup = false;
        this.finishSession({ session, reason: ExitReason.KickedOut });
      }
    };
    participantState.subscribeEvent(RoomParticipantEvent.onKickedFromRoom, onKickedFromRoom);
    return () => participantState.unsubscribeEvent(RoomParticipantEvent.onKickedFromRoom, onKickedFromRoom);
  }

  private subscribeToExitEvents(): void {
    const roomState = useRoomState();
    const onRoomEnded = (event?: { roomInfo?: { roomId?: string } }) => {
      const endedRoomId = event?.roomInfo?.roomId;
      if (!this.isRoomExitTracked() || (endedRoomId && endedRoomId !== this.currentSession?.roomId)) {
        return;
      }
      this.hasPendingRoomCleanup = false;
      this.sceneView.notifyRoomEnded();
      this.finishSession({ reason: ExitReason.RoomDismiss });
    };
    roomState.subscribeEvent(AtomicRoomEvent.onRoomEnded, onRoomEnded);
    this.unsubscribes.push(() => roomState.unsubscribeEvent(AtomicRoomEvent.onRoomEnded, onRoomEnded));

    this.unsubscribes.push(watch(() => roomState.currentRoom.value?.roomId, (roomId, previousRoomId) => {
      const isLeftRoomTracked = () => this.isRoomExitTracked() && this.currentSession?.roomId === previousRoomId;
      if (!previousRoomId || roomId === previousRoomId || !isLeftRoomTracked()) {
        return;
      }
      const finishLeftRoom = () => this.finishSession({ reason: ExitReason.RoomLeave });
      if (roomId) {
        finishLeftRoom();
        return;
      }
      queueMicrotask(() => {
        if (isLeftRoomTracked()) {
          finishLeftRoom();
        }
      });
    }));

    const { subscribeEvent, unsubscribeEvent } = useLoginState();
    const loginEvents: Array<[LoginEvent, ExitReason]> = [
      [LoginEvent.onKickedOffline, ExitReason.KickedOffline],
      [LoginEvent.onLoginExpired, ExitReason.UserSigExpired],
    ];
    loginEvents.forEach(([event, reason]) => {
      const handler = () => {
        if (!this.isRetired && this.currentSession) {
          this.finishSession({ reason });
        }
      };
      subscribeEvent(event, handler);
      this.unsubscribes.push(() => unsubscribeEvent(event, handler));
    });
  }

  private emitExited(payload: ExitedPayload): void {
    const reportListenerError = (error: unknown) => console.error('[RoomKit.exited] Listener failed:', error);
    for (const handler of [...this.exitHandlers]) {
      try {
        Promise.resolve(handler(payload)).catch(reportListenerError);
      } catch (error) {
        reportListenerError(error);
      }
    }
  }

  private async dispose(): Promise<void> {
    const errors: unknown[] = [];
    const collectError = (error: unknown) => {
      errors.push(error);
    };
    try {
      await this.leaveCurrent().catch(collectError);
      await this.logoutCurrentUser().catch(collectError);
    } finally {
      this.finishSession();
      this.unsubscribes.splice(0).forEach(unsubscribe => unsubscribe());
      this.exitHandlers.clear();
    }
    if (errors.length) {
      throw new AggregateError(errors, 'RoomKit disposal failed. Retry destroyInstance() before creating another session.');
    }
  }

  private async logoutCurrentUser(): Promise<void> {
    if (this.isLoggedIn()) {
      await useLoginState().logout();
    }
  }
}
