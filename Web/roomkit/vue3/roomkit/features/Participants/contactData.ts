import { computed, onScopeDispose, ref, toValue, watch } from 'vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import { useContactListState, useContactStore } from 'tuikit-atomicx-vue3/chat';
import { useLoginState } from 'tuikit-atomicx-vue3/room';
import { t } from '../../base';

type Contact = { userId: string; userName?: string; avatarUrl?: string };
type ContactProvider = () => Contact[] | Promise<Contact[]>;
export type ContactLoader = () => Promise<Contact[] | undefined>;

export function useContactLoader(contactList: Ref<ContactProvider | undefined>): ContactLoader {
  return async () => {
    const provider = contactList.value;
    if (!provider) {
      return undefined;
    }
    try {
      const list = await provider();
      if (!Array.isArray(list)) {
        console.error('[RoomKit.contactList] The contactList function must return an array of contacts.');
        return [];
      }
      return list.filter(item => typeof item?.userId === 'string' && item.userId.trim() !== '');
    } catch (error) {
      console.error('[RoomKit.contactList] The contactList function failed.', error);
      return [];
    }
  };
}

export interface PickerContact {
  userId: string;
  userName: string;
  occupied: boolean;
  avatarUrl: string;
}

export interface PickedContact {
  userId: string;
  userName: string;
}

const AVATAR_KEYS = ['avatarUrl', 'avatarURL', 'avatar', 'faceUrl'] as const;
const DISPLAY_NAME_KEYS = ['userName', 'username', 'nick', 'nickname', 'friendRemark', 'remark'] as const;

function firstText(item: Record<string, unknown>, keys: readonly string[], skip = ''): string {
  for (const key of keys) {
    const value = String(item[key] ?? '').trim();
    if (value && value !== skip) {
      return value;
    }
  }
  return '';
}

export function isResolvableUserId(userId: string): boolean {
  const next = userId.trim();
  if (!next || /\s/.test(next)) {
    return false;
  }
  /* IM profile misses come back as YLS#NOT_FOUND / NOT_FOUND, not real users. */
  return !/#/.test(next) && !/not[_-]?found/i.test(next);
}

/** IM userId format: letters, digits, `_` and `-`, up to 32 characters. */
export function isValidUserId(userId: string): boolean {
  return /^[A-Za-z0-9_-]{1,32}$/.test(userId);
}

export type UserIdLookupStatus = 'idle' | 'invalid' | 'checking' | 'found' | 'missing';

export interface PickerEmptyState {
  kind: 'search' | 'contacts';
  title: string;
}

/** The empty row for a list without matches; a malformed userId explains itself instead. */
export function listEmptyState(
  lookupStatus: UserIdLookupStatus,
  query: string,
): PickerEmptyState {
  if (lookupStatus === 'invalid') {
    return { kind: 'search', title: t('UserPicker.UserIdInvalid') };
  }
  if (query.trim()) {
    return { kind: 'search', title: t('Schedule.AttendeeEmpty') };
  }
  return { kind: 'contacts', title: t('Participants.ContactEmpty') };
}

const USER_ID_LOOKUP_DELAY = 300;

/** Checks with the IM profile service whether a typed userId is a real account. */
export function useUserIdLookup(userId: MaybeRefOrGetter<string>) {
  const { getContactInfo } = useContactStore();
  const lookupStatus = ref<UserIdLookupStatus>('idle');
  let lookupToken = 0;
  let lookupTimer: ReturnType<typeof setTimeout> | undefined;

  watch(() => toValue(userId).trim(), (nextUserId) => {
    lookupToken += 1;
    clearTimeout(lookupTimer);
    if (!nextUserId) {
      lookupStatus.value = 'idle';
      return;
    }
    if (!isValidUserId(nextUserId)) {
      lookupStatus.value = 'invalid';
      return;
    }
    lookupStatus.value = 'checking';
    const currentToken = lookupToken;
    lookupTimer = setTimeout(async () => {
      let isFound = false;
      try {
        const profiles = await getContactInfo([nextUserId]);
        isFound = profiles.some(profile => profile.userID === nextUserId && isResolvableUserId(profile.userID));
      } catch {
        /* A failed lookup reads as not found. */
      }
      if (currentToken === lookupToken) {
        lookupStatus.value = isFound ? 'found' : 'missing';
      }
    }, USER_ID_LOOKUP_DELAY);
  }, { immediate: true });

  onScopeDispose(() => clearTimeout(lookupTimer));

  return lookupStatus;
}

export function keepResolvedContacts(
  contacts: PickerContact[],
  resolvedIds: Iterable<string> | null | undefined,
): PickerContact[] {
  if (resolvedIds == null) {
    return contacts;
  }
  const allowed = new Set(resolvedIds);
  return contacts.filter(item => allowed.has(item.userId));
}

/** Username first. A name that is only the user id is not a name. */
export function mapFriendContacts(
  list: ReadonlyArray<object> | null | undefined,
  occupiedIds: Iterable<string> = [],
  excludeIds: Iterable<string> = [],
): PickerContact[] {
  const occupied = new Set(occupiedIds);
  const excluded = new Set(excludeIds);
  return (list ?? []).map((raw) => {
    const item = raw as Record<string, unknown>;
    const userId = String(item.userID ?? item.userId ?? '');
    return {
      userId,
      userName: firstText(item, DISPLAY_NAME_KEYS, userId) || userId,
      occupied: occupied.has(userId),
      avatarUrl: firstText(item, AVATAR_KEYS),
    };
  }).filter(item => isResolvableUserId(item.userId) && !excluded.has(item.userId));
}

export function filterContacts(contacts: PickerContact[], query: string): PickerContact[] {
  const keyword = query.trim().toLowerCase();
  if (!keyword) {
    return contacts;
  }
  return contacts.filter(item =>
    item.userName.toLowerCase().includes(keyword)
    || item.userId.toLowerCase().includes(keyword),
  );
}

export function toggleSelectedId(
  selectedIds: Set<string>,
  userId: string,
  occupied: boolean,
): Set<string> {
  if (occupied) {
    return selectedIds;
  }
  const next = new Set(selectedIds);
  if (next.has(userId)) {
    next.delete(userId);
  } else {
    next.add(userId);
  }
  return next;
}

/** Friends that the IM profile service can resolve; placeholder accounts are dropped. */
export function useResolvedContacts(
  occupiedIds: MaybeRefOrGetter<Iterable<string>> = [],
  excludeIds: MaybeRefOrGetter<Iterable<string>> = [],
  loadContactList?: ContactLoader,
) {
  const { friendList } = useContactListState();
  const { loadFriends, getContactInfo } = useContactStore();
  const resolvedIds = ref<Set<string> | null>(null);
  /** Set when the host supplies `contactList`; those contacts bypass the IM friend list. */
  const hostContacts = ref<Contact[] | null>(null);

  const contacts = computed<PickerContact[]>(() => {
    if (hostContacts.value) {
      return mapFriendContacts(hostContacts.value, toValue(occupiedIds), toValue(excludeIds));
    }
    return keepResolvedContacts(
      mapFriendContacts(friendList.value, toValue(occupiedIds), toValue(excludeIds)),
      resolvedIds.value,
    );
  });

  async function refreshContacts() {
    const provided = await loadContactList?.();
    hostContacts.value = provided ?? null;
    if (provided) {
      return;
    }
    try {
      await loadFriends();
    } catch {
      /* FRIEND_LIST_UPDATED may still fill the list. */
    }
    const ids = mapFriendContacts(friendList.value).map(item => item.userId);
    if (ids.length === 0) {
      resolvedIds.value = new Set();
      return;
    }
    try {
      const profiles = await getContactInfo(ids);
      resolvedIds.value = new Set(
        profiles.map(profile => profile.userID).filter(isResolvableUserId),
      );
    } catch {
      resolvedIds.value = null;
    }
  }

  return { contacts, refreshContacts };
}

/** Search and multi-select over the resolved friends, minus the local user. */
export function useContactPicker(occupiedIds: MaybeRefOrGetter<Iterable<string>> = [], loadContactList?: ContactLoader) {
  const { loginUserInfo } = useLoginState();
  const excludeIds = computed(() => {
    const userId = loginUserInfo.value?.userId;
    return userId ? [userId] : [];
  });
  const { contacts, refreshContacts } = useResolvedContacts(occupiedIds, excludeIds, loadContactList);

  const searchKeyword = ref('');
  const pickedIds = ref(new Set<string>());

  const visibleContacts = computed(() => filterContacts(contacts.value, searchKeyword.value));
  /** Selection order, so a newly picked contact lands at the end. Ids outside the contacts show as themselves. */
  const picked = computed<PickerContact[]>(() => {
    const byId = new Map(contacts.value.map(item => [item.userId, item]));
    return [...pickedIds.value].map(userId => byId.get(userId)
      ?? { userId, userName: userId, occupied: false, avatarUrl: '' });
  });

  function isPicked(userId: string): boolean {
    return pickedIds.value.has(userId);
  }

  function toggle(userId: string) {
    const contact = contacts.value.find(item => item.userId === userId);
    if (contact || pickedIds.value.has(userId)) {
      pickedIds.value = toggleSelectedId(pickedIds.value, userId, contact?.occupied ?? false);
    }
  }

  /** Picks an account that is not in the contacts, by its userId. */
  function addUserId(userId: string) {
    pickedIds.value = new Set([...pickedIds.value, userId]);
  }

  /** Starts a fresh pick: clears the search, preselects ids, and reloads friends. */
  function reset(selectedIds: readonly string[] = []) {
    searchKeyword.value = '';
    pickedIds.value = new Set(selectedIds);
    void refreshContacts();
  }

  function clear() {
    pickedIds.value = new Set();
  }

  /** Preselected ids may be missing from the friend list; they fall back to the user id. */
  function pickedContacts(): PickedContact[] {
    const names = new Map(contacts.value.map(item => [item.userId, item.userName.trim()]));
    return [...pickedIds.value].map(userId => ({ userId, userName: names.get(userId) || userId }));
  }

  return {
    contacts,
    searchKeyword,
    visibleContacts,
    picked,
    isPicked,
    toggle,
    addUserId,
    reset,
    clear,
    pickedContacts,
  };
}
