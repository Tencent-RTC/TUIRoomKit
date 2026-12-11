import { useEffect, useRef } from 'react';
import {
  DeviceType,
  RoomParticipantEvent,
  RoomType,
  roomParticipantClient,
  useLoginState,
  useRoomParticipantState,
  useRoomState,
} from 'tuikit-atomicx-react/room';
import type { DeviceRequestInfo, RoomUser } from 'tuikit-atomicx-react/room';
import { TUIMessageBox, TUIToast, t } from '../../../base';
import type { MessageBoxHandle } from '../../../base';
import { useRecordingNotice } from '../../../features/Recording/useRecordingNotice';
import { ClassMode } from './useClassroom';
import type { Classroom } from './useClassroom';
import { useRoomExit } from './useRoomExit';

/** Wording of a device invitation from the teacher, by device. */
const INVITATION_TEXT_KEYS: Partial<Record<DeviceType, { message: string; confirm: string }>> = {
  [DeviceType.Microphone]: { message: 'RoomNotifications.MicrophoneInvitationReceived', confirm: 'RoomNotifications.OpenMicrophone' },
  [DeviceType.Camera]: { message: 'RoomNotifications.CameraInvitationReceived', confirm: 'RoomNotifications.OpenCamera' },
  [DeviceType.ScreenShare]: { message: 'RoomNotifications.ScreenShareInvitationReceived', confirm: 'RoomNotifications.OpenScreenShare' },
};

const DEVICE_NAME_KEYS: Partial<Record<DeviceType, string>> = {
  [DeviceType.Microphone]: 'RoomNotifications.Microphone',
  [DeviceType.Camera]: 'RoomNotifications.Camera',
  [DeviceType.ScreenShare]: 'RoomNotifications.ScreenShare',
};

function nameOf(user: RoomUser): string {
  return user.userName || user.userId;
}

/**
 * Every toast and dialog raised by someone else's action in class: device and chat
 * controls, role changes, invitations, drawing permission, recording. A user's own
 * action reports its result where it runs instead.
 * Wait for a roomId before subscribing to participant events so RoomKit
 * entry does not act on participant state too early.
 */
export function useClassroomNotices(classroom: Classroom, options: { onLeave: () => void }) {
  const { currentRoom } = useRoomState();
  const { localParticipant } = useRoomParticipantState();
  const { loginUserInfo } = useLoginState();
  const { leaveRoom } = useRoomExit();

  // Outside the roomId gate on purpose: recording events come from room state rather
  // than participant state, and someone joining a room that already records is told
  // through an event the SDK replays before the room record lands.
  useRecordingNotice({
    onLeave: async () => {
      await leaveRoom();
      options.onLeave();
    },
  });

  const roomId = currentRoom?.roomId;
  const { isTeacher, classMode, isSelfDrawingAllowed } = classroom;

  // Event handlers outlive the render that bound them; they read the latest state here.
  const latestRef = useRef({ currentRoom, localParticipant, loginUserInfo, isTeacher, classMode });
  latestRef.current = { currentRoom, localParticipant, loginUserInfo, isTeacher, classMode };

  // Undefined before the local entry loads, so the state found on entry raises no toast.
  const previousDrawingRef = useRef(isSelfDrawingAllowed);
  useEffect(() => {
    const previous = previousDrawingRef.current;
    previousDrawingRef.current = isSelfDrawingAllowed;
    if (!roomId || isSelfDrawingAllowed === undefined || previous === undefined || previous === isSelfDrawingAllowed) {
      return;
    }
    TUIToast.info(t(isSelfDrawingAllowed ? 'Education.AuthOnSelf' : 'Education.AuthOffSelf', { operatorName: t('Education.Teacher') }));
  }, [roomId, isSelfDrawingAllowed]);

  useEffect(() => {
    if (!roomId) {
      return undefined;
    }

    const {
      disableUserMessage,
      approveOpenDeviceRequest,
      rejectOpenDeviceRequest,
      subscribeEvent,
      unsubscribeEvent,
    } = roomParticipantClient;

    async function onOwnerChanged({ newOwner }: { newOwner: RoomUser }) {
      if (newOwner.userId === latestRef.current.localParticipant?.userId) {
        TUIToast.info(t('RoomNotifications.BecomeOwner'));
      }
      if (latestRef.current.localParticipant?.isMessageDisabled) {
        await disableUserMessage({
          userId: newOwner.userId,
          disable: false,
        });
      }
    }

    function onAdminSet({ userInfo }: { userInfo: RoomUser }) {
      if (userInfo.userId === latestRef.current.localParticipant?.userId) {
        TUIToast.info(t('RoomNotifications.BecomeAdmin'));
      }
    }

    function onAdminRevoked({ userInfo }: { userInfo: RoomUser }) {
      if (userInfo.userId === latestRef.current.localParticipant?.userId) {
        TUIToast.info(t('RoomNotifications.AdminRevoked'));
      }
    }

    function onParticipantDeviceClosed({ device, operator }: { device: DeviceType; operator: RoomUser }) {
      // Student-facing device toasts name the actor by role ("老师"), not by display name.
      const actorName = t('Education.Teacher');
      if (device === DeviceType.Microphone) {
        TUIToast.warning(t('Education.Toast.MicOffSelf', { operatorName: actorName }));
      }
      if (device === DeviceType.Camera) {
        TUIToast.warning(t('Education.Toast.CamOffSelf', { operatorName: actorName }));
      }
      if (device === DeviceType.ScreenShare) {
        TUIToast.warning(t('RoomNotifications.ScreenShareClosed', { operatorName: nameOf(operator) }));
      }
    }

    function onParticipantMessageMuted({ muted }: { muted: boolean; operator: RoomUser }) {
      TUIToast({
        type: muted ? 'warning' : 'info',
        message: t(muted ? 'Education.Sync.YouMuted' : 'Education.Sync.YouUnmuted', { operatorName: t('Education.Teacher') }),
      });
    }

    function onAllDevicesDisabled({ device, disable, operator }: { device: DeviceType; disable: boolean; operator: RoomUser }) {
      if (operator.userId === latestRef.current.loginUserInfo?.userId) {
        return;
      }
      switch (device) {
        case DeviceType.Microphone: {
          // Small class: students read the chat line. Only the teacher toasts.
          if (latestRef.current.classMode === ClassMode.Small && !latestRef.current.isTeacher) {
            break;
          }
          TUIToast({
            type: disable ? 'warning' : 'info',
            message: t(
              disable ? 'Education.Settings.MuteAllOnRemote' : 'Education.Settings.MuteAllOffRemote',
              { operatorName: t('Education.Teacher') },
            ),
          });
          break;
        }
        case DeviceType.Camera:
          TUIToast({
            type: disable ? 'warning' : 'info',
            message: disable
              ? t('RoomNotifications.AllCamerasDisabled')
              : t('RoomNotifications.AllCamerasEnabled'),
          });
          break;
        case DeviceType.ScreenShare:
          TUIToast({
            type: disable ? 'warning' : 'info',
            message: disable
              ? t('RoomNotifications.AllScreenSharesDisabled')
              : t('RoomNotifications.AllScreenSharesEnabled'),
          });
          break;
        default:
          break;
      }
    }

    function onAllMessagesDisabled({ disable, operator }: { disable: boolean; operator: RoomUser }) {
      if (operator.userId === latestRef.current.loginUserInfo?.userId) {
        return;
      }
      TUIToast({
        type: disable ? 'warning' : 'info',
        message: t(
          disable ? 'Education.Settings.ChatOffRemote' : 'Education.Settings.ChatOnRemote',
          { operatorName: t('Education.Teacher') },
        ),
      });
    }

    // Only the teacher hears who walks out; the chat notice covers everyone else.
    function onParticipantLeft({ userInfo }: { userInfo: RoomUser }) {
      if (latestRef.current.isTeacher && userInfo.userId !== latestRef.current.localParticipant?.userId) {
        TUIToast.info(t('Education.Sync.LeftClass', { name: nameOf(userInfo) }));
      }
    }

    const messageBoxMap = new Map<string, MessageBoxHandle>();

    function onDeviceInvitationReceived({ invitation }: { invitation: DeviceRequestInfo }) {
      const { deviceType, senderUserId, senderNameCard, senderUserName } = invitation;
      const senderName = senderNameCard || senderUserName || senderUserId;
      const invitationText = INVITATION_TEXT_KEYS[deviceType];
      const invitationKey = `${deviceType}-${senderUserId}`;
      const messageBox = TUIMessageBox.confirm({
        title: t('RoomCommon.Notification'),
        message: invitationText ? t(invitationText.message, { senderName }) : '',
        closable: false,
        confirmText: invitationText ? t(invitationText.confirm) : '',
        cancelText: t('RoomNotifications.KeepOff'),
      });
      messageBoxMap.set(invitationKey, messageBox);
      void messageBox.then(async (confirmed) => {
        const stillPending = messageBoxMap.has(invitationKey);
        messageBoxMap.delete(invitationKey);
        if (!stillPending) {
          return;
        }
        if (confirmed) {
          await approveOpenDeviceRequest({ device: deviceType, userId: senderUserId });
          return;
        }
        await rejectOpenDeviceRequest({ device: deviceType, userId: senderUserId });
      });
    }

    function onDeviceRequestRejected({ request }: { request: DeviceRequestInfo }) {
      const { deviceType } = request;
      if (latestRef.current.currentRoom?.roomType === RoomType.Webinar) {
        TUIToast.warning(t('RoomNotifications.RaiseHandsRequestRejected'));
        return;
      }
      const deviceNameKey = DEVICE_NAME_KEYS[deviceType];
      if (deviceNameKey) {
        TUIToast.warning(t('RoomNotifications.DeviceRequestRejected', { deviceType: t(deviceNameKey) }));
      }
    }

    function closeInvitationBox({ invitation }: { invitation: DeviceRequestInfo }) {
      const invitationKey = `${invitation.deviceType}-${invitation.senderUserId}`;
      const messageBox = messageBoxMap.get(invitationKey);
      if (messageBox) {
        messageBoxMap.delete(invitationKey);
        messageBox.close();
      }
    }

    function onAudiencePromotedToParticipant({ userInfo }: { userInfo: RoomUser }) {
      if (userInfo.userId === latestRef.current.localParticipant?.userId) {
        TUIToast.info(t('RoomNotifications.YouArePromotedToParticipant'));
        return;
      }
      TUIToast.info(t('RoomNotifications.AudiencePromotedToParticipant', {
        userName: userInfo.userName || userInfo.userId,
      }));
    }

    const eventHandlers = [
      [RoomParticipantEvent.onOwnerChanged, onOwnerChanged],
      [RoomParticipantEvent.onAdminSet, onAdminSet],
      [RoomParticipantEvent.onAdminRevoked, onAdminRevoked],
      [RoomParticipantEvent.onParticipantDeviceClosed, onParticipantDeviceClosed],
      [RoomParticipantEvent.onParticipantMessageMuted, onParticipantMessageMuted],
      [RoomParticipantEvent.onAllDevicesDisabled, onAllDevicesDisabled],
      [RoomParticipantEvent.onAllMessagesDisabled, onAllMessagesDisabled],
      [RoomParticipantEvent.onDeviceInvitationReceived, onDeviceInvitationReceived],
      [RoomParticipantEvent.onDeviceRequestRejected, onDeviceRequestRejected],
      [RoomParticipantEvent.onDeviceInvitationCancelled, closeInvitationBox],
      [RoomParticipantEvent.onDeviceInvitationTimeout, closeInvitationBox],
      [RoomParticipantEvent.onAudiencePromotedToParticipant, onAudiencePromotedToParticipant],
      [RoomParticipantEvent.onParticipantLeft, onParticipantLeft],
    ] as const;
    eventHandlers.forEach(([event, handler]) => subscribeEvent(event, handler));

    return () => {
      eventHandlers.forEach(([event, handler]) => unsubscribeEvent(event, handler));
      messageBoxMap.forEach(box => box.close());
      messageBoxMap.clear();
    };
  }, [roomId]);
}
