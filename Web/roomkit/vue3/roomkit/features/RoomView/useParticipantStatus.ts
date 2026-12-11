import { computed } from 'vue';
import {
  DeviceStatus,
  NetworkQuality,
  RoomParticipantRole,
  useLoginState,
  useRoomParticipantState,
} from 'tuikit-atomicx-vue3/room';
import type { RoomParticipant } from 'tuikit-atomicx-vue3/room';
import { t } from '../../base';
import { participantDisplayName } from '../Participants/participantData';

/** Conversation sits far below the reported ceiling of 100, so the mic level tops out here. */
const SPEECH_PEAK = 40;
const MIC_LEVEL_MIN = 0.3;

/**
 * What a tile shows about one participant: name, devices, speaking level, role, network.
 * Shared by the conference overlays and the classroom seats; an empty seat passes no one.
 */
export function useParticipantStatus(participant: () => RoomParticipant | undefined) {
  const { speakingUsers, localParticipant, networkQualities } = useRoomParticipantState();
  const { loginUserInfo } = useLoginState();

  const userId = computed(() => participant()?.userId ?? '');
  const displayName = computed(() => {
    const member = participant();
    return member ? participantDisplayName(member) : '';
  });
  const initial = computed(() => displayName.value.charAt(0).toUpperCase());
  const isSelf = computed(() => !!userId.value && userId.value === loginUserInfo.value?.userId);
  const isMicOn = computed(() => participant()?.microphoneStatus === DeviceStatus.On);
  const isCameraOn = computed(() => participant()?.cameraStatus === DeviceStatus.On);

  const volume = computed(() => {
    if (!userId.value) {
      return 0;
    }
    const reported = speakingUsers.value.get(userId.value) ?? 0;
    // The engine reports the local user under "", so a self tile misses its own level.
    if (userId.value !== localParticipant.value?.userId) {
      return reported;
    }
    return Math.max(reported, speakingUsers.value.get('') ?? 0);
  });

  /** Engine reports 0 when silent, so any positive volume counts as speaking. */
  const isSpeaking = computed(() => isMicOn.value && volume.value > 0);

  /** Share of the mic capsule the level fills, from MIC_LEVEL_MIN to 1; each tile maps it onto its own icon. */
  const micLevel = computed(() =>
    MIC_LEVEL_MIN + (1 - MIC_LEVEL_MIN) * Math.min(volume.value / SPEECH_PEAK, 1),
  );

  const isOwner = computed(() => participant()?.role === RoomParticipantRole.Owner);
  const roleLabel = computed(() => {
    if (isOwner.value) {
      return t('Participants.Owner');
    }
    return participant()?.role === RoomParticipantRole.Admin ? t('Participants.Admin') : '';
  });

  const isNetworkPoor = computed(() =>
    !!userId.value
    && (networkQualities.value.get(userId.value)?.quality ?? NetworkQuality.Unknown) >= NetworkQuality.Poor,
  );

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
