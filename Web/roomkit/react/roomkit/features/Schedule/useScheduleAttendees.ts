import type { ContactListProvider } from '../../core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import { TUIToast } from '../../base';
import { t } from '../../i18n';
import { useResolvedContacts, useUserIdLookup } from '../Participants/contactData';
import type { PickedContact } from '../Participants/contactData';
import { attendeeChipLabel, attendeeSearchHits, uniqueParticipantIds } from './SchedulePanel/scheduleForm';
import type { AttendeeHit } from './SchedulePanel/scheduleForm';

const NO_OCCUPIED_IDS: string[] = [];
export function useScheduleAttendees(
  props: { contactList?: ContactListProvider; modelValue: string[]; knownNames: Record<string, string> },
  emit: (userIds: string[]) => void,
) {
  const [searchKeyword, setSearchKeywordState] = useState('');
  const [isAttendeeMenuOpen, setIsAttendeeMenuOpenState] = useState(false);
  const [isContactsOpen, setIsContactsOpen] = useState(false);
  const [attendeeHits, setAttendeeHitsState] = useState<AttendeeHit[]>([]);
  const [attendeeNames, setAttendeeNamesState] = useState(() => new Map<string, string>());
  const { loginUserInfo } = useLoginState();
  const loginUserId = loginUserInfo?.userId;
  const excludeIds = useMemo(() => (loginUserId ? [loginUserId] : []), [loginUserId]);
  const { contacts, refreshContacts } = useResolvedContacts(NO_OCCUPIED_IDS, excludeIds, props.contactList);
  const contactsById = new Map(contacts.map(contact => [contact.userId, contact]));
  const searchKeywordRef = useRef(searchKeyword);
  const attendeeHitsRef = useRef(attendeeHits);
  const attendeeNamesRef = useRef(attendeeNames);
  const modelValueRef = useRef(props.modelValue);
  modelValueRef.current = props.modelValue;
  const typedUserId = searchKeyword.trim();
  const isTypedUserIdTaken = props.modelValue.includes(typedUserId) || contactsById.has(typedUserId);
  const userIdLookupStatus = useUserIdLookup(isTypedUserIdTaken ? '' : typedUserId);
  const canAddTypedUserId = userIdLookupStatus === 'found';
  const isUserIdChecking = userIdLookupStatus === 'checking';
  const attendeeEmptyText = (() => {
    if (userIdLookupStatus === 'invalid') {
      return t('UserPicker.UserIdInvalid');
    }
    if (userIdLookupStatus === 'checking') {
      return t('Schedule.AttendeeSearch');
    }
    return t('Schedule.AttendeeEmpty');
  })();
  function setSearchKeyword(value: string) {
    searchKeywordRef.current = value;
    setSearchKeywordState(value);
  }
  function setIsAttendeeMenuOpen(value: boolean) {
    setIsAttendeeMenuOpenState(value);
  }
  function setAttendeeHits(value: AttendeeHit[]) {
    attendeeHitsRef.current = value;
    setAttendeeHitsState(value);
  }
  function setAttendeeNames(value: Map<string, string>) {
    attendeeNamesRef.current = value;
    setAttendeeNamesState(value);
  }
  function emitModelValue(userIds: string[]) {
    modelValueRef.current = userIds;
    emit(userIds);
  }
  const scheduleAttendees = props.modelValue.map(userId => ({
    userId,
    avatarUrl: contactsById.get(userId)?.avatarUrl ?? '',
    displayName: attendeeChipLabel(userId, [
      attendeeNames.get(userId) ?? '',
      props.knownNames[userId] ?? '',
      contactsById.get(userId)?.userName ?? '',
    ]),
  }));
  const refreshContactsRef = useRef(refreshContacts);
  refreshContactsRef.current = refreshContacts;
  useEffect(() => {
    void refreshContactsRef.current();
  }, []);
  function searchAttendees(keyword = searchKeywordRef.current) {
    setIsAttendeeMenuOpen(!!keyword.trim());
    setAttendeeHits(attendeeSearchHits(keyword, modelValueRef.current, contacts));
  }
  function openContacts() {
    setIsAttendeeMenuOpen(false);
    setIsContactsOpen(true);
  }
  function applyContacts(users: PickedContact[]) {
    const userIds = uniqueParticipantIds(users.map(user => user.userId));
    setAttendeeNames(new Map(users.map(user => [user.userId, user.userName.trim() || user.userId])));
    emitModelValue(userIds);
    setIsContactsOpen(false);
  }
  function removeAttendee(userId: string) {
    const next = new Map(attendeeNamesRef.current);
    next.delete(userId);
    setAttendeeNames(next);
    emitModelValue(modelValueRef.current.filter(selectedId => selectedId !== userId));
  }
  function commitAttendee(userId?: string) {
    if (userId && !modelValueRef.current.includes(userId)) {
      emitModelValue([...modelValueRef.current, userId]);
    }
    setSearchKeyword('');
    setIsAttendeeMenuOpen(false);
    setAttendeeHits([]);
  }
  function pickAttendee(userId: string) {
    const attendee = attendeeHitsRef.current.find(user => user.userId === userId);
    if (attendee) {
      setAttendeeNames(new Map(attendeeNamesRef.current).set(userId, attendee.displayName.trim() || userId));
    }
    commitAttendee(userId);
  }
  function resolveContactId() {
    const userId = searchKeywordRef.current.trim();
    if (!userId) {
      return undefined;
    }
    if (contactsById.has(userId)) {
      return userId;
    }
    return attendeeHitsRef.current.length === 1 ? attendeeHitsRef.current[0].userId : undefined;
  }
  function addTypedUserId() {
    if (!canAddTypedUserId) {
      return;
    }
    const userId = typedUserId;
    commitAttendee(userId);
    TUIToast.success(t('UserPicker.UserIdAdded', { name: userId }));
  }
  function addAttendee() {
    if (canAddTypedUserId) {
      addTypedUserId();
      return;
    }
    const userId = resolveContactId();
    if (userId || !searchKeywordRef.current.trim()) {
      commitAttendee(userId);
    } else {
      setIsAttendeeMenuOpen(true);
      setAttendeeHits([]);
    }
  }
  function flushInput() {
    commitAttendee(resolveContactId());
  }
  return {
    searchKeyword, setSearchKeyword, isAttendeeMenuOpen, setIsAttendeeMenuOpen, attendeeHits,
    isContactsOpen, setIsContactsOpen, scheduleAttendees,
    typedUserId, canAddTypedUserId, isUserIdChecking, attendeeEmptyText, addTypedUserId,
    searchAttendees, openContacts, applyContacts, pickAttendee, removeAttendee, addAttendee, flushInput,
  };
}
