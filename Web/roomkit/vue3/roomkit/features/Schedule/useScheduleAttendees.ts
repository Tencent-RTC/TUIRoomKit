import { computed, onMounted, ref } from 'vue';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import { TUIToast, t } from '../../base';
import { useResolvedContacts, useUserIdLookup } from '../Participants/contactData';
import type { ContactLoader, PickedContact } from '../Participants/contactData';
import { attendeeChipLabel, attendeeSearchHits, uniqueParticipantIds } from './SchedulePanel/scheduleForm';
import type { AttendeeHit } from './SchedulePanel/scheduleForm';

export function useScheduleAttendees(
  props: { modelValue: string[]; knownNames: Record<string, string>; loadContactList?: ContactLoader },
  emit: (event: 'update:modelValue', userIds: string[]) => void,
) {
  const searchKeyword = ref('');
  const isAttendeeMenuOpen = ref(false);
  const isContactsOpen = ref(false);
  const attendeeNames = ref(new Map<string, string>());
  const { loginUserInfo } = useLoginState();
  const excludeIds = computed(() => loginUserInfo.value?.userId ? [loginUserInfo.value.userId] : []);
  const { contacts, refreshContacts } = useResolvedContacts([], excludeIds, props.loadContactList);
  const contactsById = computed(() => new Map(contacts.value.map(contact => [contact.userId, contact])));
  const attendeeHits = ref<AttendeeHit[]>([]);
  const typedUserId = computed(() => searchKeyword.value.trim());
  const isTypedUserIdTaken = computed(() => props.modelValue.includes(typedUserId.value)
    || contactsById.value.has(typedUserId.value));
  const userIdLookupStatus = useUserIdLookup(() => (isTypedUserIdTaken.value ? '' : typedUserId.value));
  const canAddTypedUserId = computed(() => userIdLookupStatus.value === 'found');
  const isUserIdChecking = computed(() => userIdLookupStatus.value === 'checking');
  const attendeeEmptyText = computed(() => {
    if (userIdLookupStatus.value === 'invalid') {
      return t('UserPicker.UserIdInvalid');
    }
    if (userIdLookupStatus.value === 'checking') {
      return t('Schedule.AttendeeSearch');
    }
    return t('Schedule.AttendeeEmpty');
  });
  const scheduleAttendees = computed(() => props.modelValue.map(userId => ({
    userId,
    avatarUrl: contactsById.value.get(userId)?.avatarUrl ?? '',
    displayName: attendeeChipLabel(userId, [
      attendeeNames.value.get(userId) ?? '',
      props.knownNames[userId] ?? '',
      contactsById.value.get(userId)?.userName ?? '',
    ]),
  })));
  onMounted(() => {
    void refreshContacts();
  });
  function searchAttendees() {
    isAttendeeMenuOpen.value = !!searchKeyword.value.trim();
    attendeeHits.value = attendeeSearchHits(searchKeyword.value, props.modelValue, contacts.value);
  }
  function openContacts() {
    isAttendeeMenuOpen.value = false;
    isContactsOpen.value = true;
  }
  function applyContacts(users: PickedContact[]) {
    const userIds = uniqueParticipantIds(users.map(user => user.userId));
    attendeeNames.value = new Map(users.map(user => [user.userId, user.userName.trim() || user.userId]));
    emit('update:modelValue', userIds);
    isContactsOpen.value = false;
  }
  function removeAttendee(userId: string) {
    attendeeNames.value.delete(userId);
    emit('update:modelValue', props.modelValue.filter(selectedId => selectedId !== userId));
  }
  function commitAttendee(userId?: string) {
    if (userId && !props.modelValue.includes(userId)) {
      emit('update:modelValue', [...props.modelValue, userId]);
    }
    searchKeyword.value = '';
    isAttendeeMenuOpen.value = false;
    attendeeHits.value = [];
  }
  function pickAttendee(userId: string) {
    const attendee = attendeeHits.value.find(user => user.userId === userId);
    if (attendee) {
      attendeeNames.value.set(userId, attendee.displayName.trim() || userId);
    }
    commitAttendee(userId);
  }
  function addTypedUserId() {
    if (!canAddTypedUserId.value) {
      return;
    }
    const userId = typedUserId.value;
    commitAttendee(userId);
    TUIToast.success(t('UserPicker.UserIdAdded', { name: userId }));
  }
  function resolveContactId() {
    const userId = searchKeyword.value.trim();
    if (!userId) {
      return undefined;
    }
    if (contactsById.value.has(userId)) {
      return userId;
    }
    return attendeeHits.value.length === 1 ? attendeeHits.value[0].userId : undefined;
  }
  function addAttendee() {
    if (canAddTypedUserId.value) {
      addTypedUserId();
      return;
    }
    const userId = resolveContactId();
    if (userId || !searchKeyword.value.trim()) {
      commitAttendee(userId);
    } else {
      isAttendeeMenuOpen.value = true;
      attendeeHits.value = [];
    }
  }
  function flushInput() {
    commitAttendee(resolveContactId());
  }
  return {
    searchKeyword, isAttendeeMenuOpen, attendeeHits, isContactsOpen, scheduleAttendees,
    typedUserId, canAddTypedUserId, isUserIdChecking, attendeeEmptyText, addTypedUserId,
    searchAttendees, openContacts, applyContacts, pickAttendee, removeAttendee, addAttendee, flushInput,
  };
}
