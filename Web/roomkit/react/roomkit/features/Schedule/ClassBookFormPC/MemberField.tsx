import type { ContactListProvider } from '../../../core';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import { IconClose, IconUserPlus, TUIAvatar, TUIButton, TUIDialog, TUIInput, TUIPopover, TUIToast, useI18n } from '../../../base';
import UserPickerPC from '../../Participants/UserPickerPC/UserPickerPC';
import { useResolvedContacts, useUserIdLookup } from '../../Participants/contactData';
import type { PickedContact, PickerContact } from '../../Participants/contactData';
import { CLASS_MODES } from '../classMode';

interface MemberFieldProps {
  contactList?: ContactListProvider;
  modelValue: PickedContact[];
  maxCount?: number;
  onUpdateModelValue: (users: PickedContact[]) => void;
}
export interface MemberFieldHandle {
  showMemberLimit: () => void;
}
const EMPTY_IDS: string[] = [];

const MemberField = forwardRef<MemberFieldHandle, MemberFieldProps>(({ contactList, modelValue, maxCount, onUpdateModelValue }, ref) => {
  const { t } = useI18n();
  const { loginUserInfo } = useLoginState();
  const selfId = loginUserInfo?.userId;
  const excludeIds = useMemo(() => selfId ? [selfId] : [], [selfId]);
  const { contacts, refreshContacts } = useResolvedContacts(EMPTY_IDS, excludeIds, contactList);
  const refreshContactsRef = useRef(refreshContacts);
  refreshContactsRef.current = refreshContacts;
  const fieldRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [isMenuOpen, setMenuOpen] = useState(false);
  const [isPickerOpen, setPickerOpen] = useState(false);
  const [isMemberLimitOpen, setMemberLimitOpen] = useState(false);
  const isSmallLimit = maxCount === CLASS_MODES.small.maxMembers;
  const keyword = query.trim().toLowerCase();
  const hits = !keyword
    ? []
    : contacts.filter(contact => !modelValue.some(user => user.userId === contact.userId)
      && (contact.userName.toLowerCase().includes(keyword) || contact.userId.toLowerCase().includes(keyword)));
  const selectedIds = useMemo(() => modelValue.map(user => user.userId), [modelValue]);
  const typedUserId = query.trim();
  const isTypedUserIdTaken = modelValue.some(user => user.userId === typedUserId)
    || contacts.some(contact => contact.userId === typedUserId);
  const userIdLookupStatus = useUserIdLookup(isTypedUserIdTaken ? '' : typedUserId);
  const canAddTypedUserId = userIdLookupStatus === 'found';
  /* A missing userId falls through to the plain "not found" text. */
  let emptyText = t('Schedule.AttendeeEmpty');
  if (userIdLookupStatus === 'invalid') emptyText = t('UserPicker.UserIdInvalid');
  else if (userIdLookupStatus === 'checking') emptyText = t('Schedule.AttendeeSearch');

  useEffect(() => {
    refreshContactsRef.current();
  }, []);
  useImperativeHandle(ref, () => ({ showMemberLimit: () => setMemberLimitOpen(true) }), []);

  function pick(contact: PickerContact) {
    onUpdateModelValue([...modelValue, { userId: contact.userId, userName: contact.userName }]);
    setQuery('');
    setMenuOpen(false);
  }
  function addTypedUserId() {
    onUpdateModelValue([...modelValue, { userId: typedUserId, userName: typedUserId }]);
    TUIToast.success(t('UserPicker.UserIdAdded', { name: typedUserId }));
    setQuery('');
    setMenuOpen(false);
  }
  function handlePicked(users: PickedContact[]) {
    if (maxCount !== undefined && users.length > maxCount) {
      setMemberLimitOpen(true);
      return;
    }
    onUpdateModelValue(users);
    setPickerOpen(false);
  }

  return (
    <div className="preclass-member">
      <TUIPopover
        open={isMenuOpen}
        onUpdateOpen={(isOpen) => {
          if (!isOpen) setMenuOpen(false);
        }}
        placement="bottom-start"
        offset={4}
        padded={false}
        contentSlot={(
          <div className="preclass-member-menu" style={{ width: fieldRef.current?.offsetWidth }}>
            {!hits.length && !canAddTypedUserId && <p className="preclass-member-empty">{emptyText}</p>}
            {hits.map(hit => (
              <button key={hit.userId} type="button" className="preclass-member-hit" onClick={() => pick(hit)}>
                <TUIAvatar size={20} src={hit.avatarUrl} alt={hit.userName} />
                <b>{hit.userName}</b>
              </button>
            ))}
            {canAddTypedUserId && (
              <>
                {hits.length
                  ? <div className="preclass-member-uid-sep" />
                  : <p className="preclass-member-uid-hint">{t('UserPicker.UserIdNotInContacts', { id: typedUserId })}</p>}
                <button type="button" className="preclass-member-hit preclass-member-uid-action" onClick={addTypedUserId}>
                  <span className="preclass-member-uid-icon"><IconUserPlus size={18} /></span>
                  <span className="preclass-member-uid-text">
                    <span className="preclass-member-uid-title">
                      {t('UserPicker.UserIdAddTitle')}
                      <code>{typedUserId}</code>
                    </span>
                    <span className="preclass-member-uid-desc">{t('UserPicker.UserIdAddDesc')}</span>
                  </span>
                  <span className="preclass-member-uid-btn">{t('UserPicker.UserIdAdd')}</span>
                </button>
              </>
            )}
          </div>
        )}
      >
        <div ref={fieldRef} className="preclass-member-field">
          <TUIInput
            modelValue={query}
            onUpdateModelValue={(value) => {
              const next = String(value ?? '');
              setQuery(next);
              setMenuOpen(!!next.trim());
            }}
            className="preclass-member-input"
            type="text"
            clearable
            placeholder={t('Schedule.ParticipantsPlaceholder')}
            aria-label={t('Preclass.Members')}
            onFocus={() => setMenuOpen(!!query.trim())}
            // Enter adds a member and never submits the booking form.
            onEnter={(event) => {
              event.preventDefault();
              if (canAddTypedUserId) {
                addTypedUserId();
                return;
              }
              if (hits.length === 1) pick(hits[0]);
            }}
            suffixSlot={(
              <TUIButton
                className="preclass-member-add"
                variant="ghost"
                size="sm"
                title={t('Schedule.PickContacts')}
                aria-label={t('Schedule.PickContacts')}
                onClick={(event) => {
                  event.stopPropagation();
                  setMenuOpen(false);
                  setPickerOpen(true);
                }}
              >
                <IconUserPlus size={16} />
              </TUIButton>
            )}
          />
        </div>
      </TUIPopover>
      {!!modelValue.length && (
        <div className="preclass-member-chips">
          {modelValue.map(user => (
            <span key={user.userId} className="preclass-member-chip">
              <TUIAvatar size={18} src={contacts.find(contact => contact.userId === user.userId)?.avatarUrl ?? ''} alt={user.userName} />
              <b>{user.userName}</b>
              <button type="button" className="preclass-member-remove" aria-label={t('Schedule.RemoveParticipant', { userId: user.userName })} onClick={() => onUpdateModelValue(modelValue.filter(member => member.userId !== user.userId))}><IconClose size={10} /></button>
            </span>
          ))}
          <span className="preclass-member-count">{t('Schedule.AttendeeCount', { count: modelValue.length })}</span>
        </div>
      )}
      <UserPickerPC contactList={contactList} open={isPickerOpen} onUpdateOpen={setPickerOpen} mode="schedule" canAddByUserId selectedIds={selectedIds} onConfirm={handlePicked} />
      <TUIDialog open={isMemberLimitOpen} onUpdateOpen={setMemberLimitOpen} width="380px" title={t(isSmallLimit ? 'Preclass.SmallMemberTitle' : 'Preclass.OneMemberTitle')} confirmText={t('Preclass.GotIt')} cancelText="" onConfirm={() => setMemberLimitOpen(false)}>
        {t(isSmallLimit ? 'Preclass.SmallMember' : 'Preclass.OneMember')}
      </TUIDialog>
    </div>
  );
});
MemberField.displayName = 'MemberField';
export default MemberField;
