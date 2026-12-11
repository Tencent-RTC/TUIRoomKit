import {
  DeviceStatus,
  NetworkQuality,
  RoomParticipantRole,
  useLoginState,
  useRoomParticipantState,
} from 'tuikit-atomicx-react/room';
import type { RoomParticipant } from 'tuikit-atomicx-react/room';
import { useI18n } from '../../i18n';
import { participantDisplayName } from '../Participants/participantData';

/** Conversation sits far below the reported ceiling of 100, so the mic level tops out here. */
const SPEECH_PEAK = 40;
const MIC_LEVEL_MIN = 0.3;

/**
 * What a tile shows about one participant: name, devices, speaking level, role, network.
 * Shared by the conference overlays and the classroom seats; an empty seat passes no one.
 */
export function useParticipantStatus(participant: RoomParticipant | undefined) {
  const { t } = useI18n();
  const { speakingUsers, localParticipant, networkQualities } = useRoomParticipantState();
  const { loginUserInfo } = useLoginState();

  const userId = participant?.userId ?? '';
  const displayName = participant ? participantDisplayName(participant) : '';
  const initial = displayName.charAt(0).toUpperCase();
  const isSelf = !!userId && userId === loginUserInfo?.userId;
  const isMicOn = participant?.microphoneStatus === DeviceStatus.On;
  const isCameraOn = participant?.cameraStatus === DeviceStatus.On;

  let volume = 0;
  if (userId) {
    const reported = speakingUsers.get(userId) ?? 0;
    // The engine reports the local user under "", so a self tile misses its own level.
    volume = userId !== localParticipant?.userId ? reported : Math.max(reported, speakingUsers.get('') ?? 0);
  }

  /** Engine reports 0 when silent, so any positive volume counts as speaking. */
  const isSpeaking = isMicOn && volume > 0;

  /** Share of the mic capsule the level fills, from MIC_LEVEL_MIN to 1; each tile maps it onto its own icon. */
  const micLevel = MIC_LEVEL_MIN + (1 - MIC_LEVEL_MIN) * Math.min(volume / SPEECH_PEAK, 1);

  const isOwner = participant?.role === RoomParticipantRole.Owner;
  let roleLabel = '';
  if (isOwner) {
    roleLabel = t('Participants.Owner');
  } else if (participant?.role === RoomParticipantRole.Admin) {
    roleLabel = t('Participants.Admin');
  }

  const isNetworkPoor = !!userId
    && (networkQualities.get(userId)?.quality ?? NetworkQuality.Unknown) >= NetworkQuality.Poor;

  return {
    displayName,
    initial,
    isSelf,
    isMicOn,
    isCameraOn,
    isSpeaking,
    micLevel,
    isOwner,
    roleLabel,
    isNetworkPoor,
  };
}
