import { t } from '../../base';
import { RoomKitManager, createListeners, legacySessionListener } from '../roomkitManager/RoomKitManager';
import { RoomKitExitReason, RoomKitInterceptorAction, RoomKitScene } from '../roomkitManager/types';
import { applyUIConfig } from '../roomkitManager/uiConfig';
import { ExitReason, RoomScene } from './types';
import { validateParameters } from './validation';
import type {
  CoursewareItem,
  CreateAndJoinOptions,
  Credentials,
  ExitedPayload,
  InterceptorAction,
  InterceptorHandler,
  LegacyRoomKitJoinOptions,
  RoomKitEventMap,
  UIConfig,
} from './types';

const exitReasons: Record<RoomKitExitReason, ExitReason> = {
  [RoomKitExitReason.roomLeave]: ExitReason.RoomLeave,
  [RoomKitExitReason.roomDismiss]: ExitReason.RoomDismiss,
  [RoomKitExitReason.kickedOut]: ExitReason.KickedOut,
  [RoomKitExitReason.kickedOffline]: ExitReason.KickedOffline,
  [RoomKitExitReason.userSigExpired]: ExitReason.UserSigExpired,
};

function toManagerOptions({ scene, mediaPreference, ...options }: Omit<CreateAndJoinOptions, 'roomId'>) {
  return {
    ...options,
    scene: scene === RoomScene.Education ? RoomKitScene.education : RoomKitScene.conference,
    autoOpenMicrophone: mediaPreference?.preferMicrophoneOn,
    autoOpenCamera: mediaPreference?.preferCameraOn,
  };
}

export class RoomKit {
  private static instance?: RoomKit;
  private readonly exitHandlers = createListeners<ExitedPayload>('RoomKit.exited');

  private constructor(private readonly manager: RoomKitManager) {
    this.manager[legacySessionListener] = (event) => {
      if ('disposed' in event) {
        this.exitHandlers.clear();
        RoomKit.instance = undefined;
        return;
      }
      this.exitHandlers.emit({
        roomId: event.roomId,
        reason: 'reason' in event ? exitReasons[event.reason] : ExitReason.EnterFailed,
        ...('error' in event && event.error !== undefined ? { error: event.error } : {}),
      });
    };
  }

  @validateParameters('getInstance')
  static getInstance(credentials: Credentials): RoomKit {
    const manager = RoomKitManager.getInstance(credentials);
    if (this.instance?.manager !== manager) {
      this.instance = new RoomKit(manager);
    }
    return this.instance;
  }

  @validateParameters('destroyInstance')
  static async destroyInstance(): Promise<void> {
    await RoomKitManager.destroyInstance();
  }

  @validateParameters('createAndJoin')
  createAndJoin(options: CreateAndJoinOptions): Promise<void> {
    const { roomId, ...entryOptions } = options;
    return this.manager.createAndJoin(roomId, toManagerOptions(entryOptions));
  }

  @validateParameters('join')
  join(options: LegacyRoomKitJoinOptions): Promise<void> {
    const { roomId, ...entryOptions } = options;
    return this.manager.join(roomId, toManagerOptions(entryOptions));
  }

  @validateParameters('leave')
  leave(): Promise<void> {
    return this.manager.leave();
  }

  @validateParameters('end')
  end(): Promise<void> {
    return this.manager.end();
  }

  /** @deprecated Use RoomKitManager.setUIConfig for new integrations. */
  @validateParameters('setUIConfig')
  setUIConfig(options: UIConfig): void {
    if (this !== RoomKit.instance) {
      throw new Error(`[RoomKit.setUIConfig] ${t('RoomKitDeveloper.Disposed')}`);
    }
    applyUIConfig(options);
  }

  @validateParameters('on')
  on<K extends keyof RoomKitEventMap>(event: K, handler: (payload: RoomKitEventMap[K]) => void): () => void {
    this.exitHandlers.add(handler);
    return () => this.off(event, handler);
  }

  @validateParameters('off')
  off<K extends keyof RoomKitEventMap>(_event: K, handler: (payload: RoomKitEventMap[K]) => void): void {
    this.exitHandlers.remove(handler);
  }

  /** While any interceptor is registered, it replaces the built-in confirmation for that action. */
  @validateParameters('onWill')
  onWill(action: InterceptorAction, handler: InterceptorHandler): () => void {
    return this.manager.onWill(RoomKitInterceptorAction[action], handler);
  }

  @validateParameters('setCoursewareList')
  setCoursewareList(coursewareList: CoursewareItem[]): void {
    this.manager.setCoursewareList(coursewareList);
  }
}
