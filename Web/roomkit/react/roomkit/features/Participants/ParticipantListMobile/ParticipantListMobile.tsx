import type { ContactListProvider } from '../../../core';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import {
  IconChevron,
  IconSearch,
  IconUserPlus,
  TUIEmptyState,
  TUIInput,
} from '../../../base';
import { useI18n } from '../../../i18n';
import { useParticipantCall, useRoomControlActions } from '../participantActions';
import { useParticipantAutoLoad, useParticipantList, useRoomControls } from '../participantData';
import { useSectionFlex } from '../useSectionFlex';
import UserPickerMobile from '../UserPickerMobile/UserPickerMobile';
import ParticipantActionSheet from './ParticipantActionSheet';
import ParticipantMemberSheet from './ParticipantMemberSheet';
import ParticipantRow from './ParticipantRow';
import PendingRow from './PendingRow';
import './ParticipantListMobile.scss';

export interface ParticipantListMobileProps {
  contactList?: ContactListProvider;
  className?: string;
  style?: CSSProperties;
}

export function ParticipantListMobile(props: ParticipantListMobileProps) {
  const { className, style } = props;
  const { t } = useI18n();

  const [joinedExpanded, setJoinedExpanded] = useState(true);
  const [pendingExpanded, setPendingExpanded] = useState(true);
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [memberSheetOpen, setMemberSheetOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');

  useParticipantAutoLoad();
  const {
    searchKeyword,
    setSearchKeyword,
    isSearchEmpty,
    searchEmptyDesc,
    joinedRows,
    pendingRows,
    joinedCount,
    pendingCount,
    hasPending,
    canCallAll,
    joinedIds,
    occupiedIds,
  } = useParticipantList();
  const { bodyRef, joinedSectionRef, joinedTall } = useSectionFlex(
    [joinedRows.length, pendingRows.length, joinedExpanded, pendingExpanded, hasPending],
  );
  const { canManageMembers, microphoneControl, cameraControl, screenShareControl } = useRoomControls();
  const { toggleAllMicrophone, toggleAllCamera, toggleAllScreenShare } = useRoomControlActions();
  const { invitePickerOpen, setInvitePickerOpen, openInvitePicker, callAll, inviteContacts } = useParticipantCall();

  function openMemberSheet(userId: string) {
    setSelectedUserId(userId);
    setMemberSheetOpen(true);
  }

  return (
    <div className={['participant-list-mobile', className ?? ''].filter(Boolean).join(' ')} style={style}>
      <div className="participant-list-mobile-body">
        <div className="participant-list-mobile-toolbar">
          <TUIInput
            modelValue={searchKeyword}
            onUpdateModelValue={value => setSearchKeyword(String(value ?? ''))}
            className="participant-list-mobile-search"
            size="sm"
            placeholder={t('Participants.SearchPlaceholder')}
            prefixSlot={<IconSearch className="participant-list-mobile-search-icon" size={14} />}
          />
          <div
            className="participant-list-mobile-invite"
            role="button"
            tabIndex={0}
            aria-label={t('Participants.Invite')}
            onClick={openInvitePicker}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                openInvitePicker();
              }
            }}
          >
            <IconUserPlus size={16} />
          </div>
        </div>

        {isSearchEmpty && !hasPending
          ? (
            <div className="participant-list-mobile-empty">
              <TUIEmptyState
                title={t('Participants.SearchEmpty')}
                desc={(
                  <>
                    {searchEmptyDesc.before}
                    <mark>{searchEmptyDesc.query}</mark>
                    {searchEmptyDesc.after}
                  </>
                )}
              >
                <div className="participant-list-mobile-empty-actions">
                  <div className="participant-list-mobile-empty-btn" role="button" tabIndex={0} onClick={() => setSearchKeyword('')}>
                    {t('Participants.ClearSearch')}
                  </div>
                  <div className="participant-list-mobile-empty-btn is-primary" role="button" tabIndex={0} onClick={openInvitePicker}>
                    {t('Participants.Invite')}
                  </div>
                </div>
              </TUIEmptyState>
            </div>
          )
          : (
            <div ref={bodyRef} className="participant-list-mobile-groups">
              <section
                ref={joinedSectionRef}
                className={['participant-list-mobile-section is-joined', joinedTall ? 'is-fill' : ''].filter(Boolean).join(' ')}
              >
                <div className="participant-list-mobile-section-bar">
                  <div
                    className="participant-list-mobile-section-toggle"
                    role="button"
                    tabIndex={0}
                    aria-expanded={joinedExpanded}
                    onClick={() => setJoinedExpanded(!joinedExpanded)}
                  >
                    <IconChevron
                      className={['participant-list-mobile-section-chev', joinedExpanded ? '' : 'is-collapsed'].filter(Boolean).join(' ')}
                      size={12}
                    />
                    <span>{t('Participants.Joined')}</span>
                    <span className="participant-list-mobile-section-count">{joinedCount}</span>
                  </div>
                </div>
                {joinedExpanded && (
                  <div className="participant-list-mobile-section-body">
                    {joinedRows.length === 0 && (
                      <TUIEmptyState compact title={t('Participants.Empty')} />
                    )}
                    {joinedRows.map(row => <ParticipantRow key={row.userId} row={row} onSelect={openMemberSheet} />)}
                  </div>
                )}
              </section>

              {hasPending && (
                <section className="participant-list-mobile-section is-pending">
                  <div className="participant-list-mobile-section-bar">
                    <div
                      className="participant-list-mobile-section-toggle"
                      role="button"
                      tabIndex={0}
                      aria-expanded={pendingExpanded}
                      onClick={() => setPendingExpanded(!pendingExpanded)}
                    >
                      <IconChevron
                        className={['participant-list-mobile-section-chev', pendingExpanded ? '' : 'is-collapsed'].filter(Boolean).join(' ')}
                        size={12}
                      />
                      <span>{t('Participants.Pending')}</span>
                      <span className="participant-list-mobile-section-count">{pendingCount}</span>
                    </div>
                    {pendingRows.length > 0 && (
                      <div
                        className={['participant-list-mobile-call-all', canCallAll ? '' : 'is-disabled'].filter(Boolean).join(' ')}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          void callAll();
                        }}
                      >
                        {t('Participants.CallAll')}
                      </div>
                    )}
                  </div>
                  {pendingExpanded && (
                    <div className="participant-list-mobile-section-body">
                      {pendingRows.length === 0 && (
                        <TUIEmptyState compact title={t('Participants.Empty')} />
                      )}
                      {pendingRows.map(row => <PendingRow key={row.userId} row={row} />)}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
      </div>

      {canManageMembers && (
        <footer className="participant-list-mobile-footer">
          <div
            className={['participant-list-mobile-footer-btn', microphoneControl.active ? 'is-on' : ''].filter(Boolean).join(' ')}
            role="button"
            tabIndex={0}
            onClick={() => {
              void toggleAllMicrophone();
            }}
          >
            {microphoneControl.label}
          </div>
          <div
            className={['participant-list-mobile-footer-btn', cameraControl.active ? 'is-on' : ''].filter(Boolean).join(' ')}
            role="button"
            tabIndex={0}
            onClick={() => {
              void toggleAllCamera();
            }}
          >
            {cameraControl.label}
          </div>
          <div className="participant-list-mobile-footer-btn" role="button" tabIndex={0} onClick={() => setMoreSheetOpen(true)}>
            {t('Room.More')}
          </div>
        </footer>
      )}

      <ParticipantMemberSheet open={memberSheetOpen} userId={selectedUserId} onUpdateOpen={setMemberSheetOpen} />
      <ParticipantActionSheet
        open={moreSheetOpen}
        groups={[[screenShareControl]]}
        split
        onUpdateOpen={setMoreSheetOpen}
        onSelect={() => {
          void toggleAllScreenShare();
        }}
      />

      <UserPickerMobile
        contactList={props.contactList}
        open={invitePickerOpen}
        occupiedIds={occupiedIds}
        joinedIds={joinedIds}
        canAddByUserId
        onUpdateOpen={setInvitePickerOpen}
        onConfirm={(contacts) => {
          void inviteContacts(contacts);
        }}
      />
    </div>
  );
}

export default ParticipantListMobile;
