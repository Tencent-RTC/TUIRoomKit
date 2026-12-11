import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { FillMode, RoomParticipantView, VideoStreamType, useRoomState } from 'tuikit-atomicx-react/room';
import {
  IconChat,
  IconClose,
  IconCloud,
  IconEduStageEmpty,
  IconEduSwap,
  IconFullscreen,
  IconLeave,
  IconShare,
  RoomKitProvider,
  TUIButton,
  TUIDialog,
  TUIDragContainer,
  TUIInput,
  TUILoading,
  TUIPopover,
  TUISwitch,
  TUIToast,
  TUITooltip,
  useFullscreen,
  useI18n,
  useUIConfig,
} from '../../base';
import type { DragContainerEdge, DragContainerPosition, RoomKitProviderExpose } from '../../base';
import type { ElementRef } from '../../base/headless/types';
import { roomEntry } from '../../core/session';
import type { RoomEntryPhase } from '../../core/session';
import type { CoursewareItem } from '../../core/types';
import {
  AnnotationButton,
  CameraButton,
  CoursewareList,
  CurrentEduRoomInfoPC,
  LocalNetworkInfoPC,
  MicButton,
  ParticipantButtonPC,
  EduRoster,
  RoomChat,
  SettingButtonPC,
  SettingsDialogPC,
  Trophy,
  WhiteboardView,
} from '../../features';
import type { SettingsTab } from '../../features';
import ToolbarButtonPC from '../../layouts/ToolbarButtonPC/ToolbarButtonPC';
import EducationParticipantOverlay from './EducationParticipantOverlay';
import { ClassMode, useClassroom } from './hooks/useClassroom';
import { EDU_CLASS_EVENT_ID, useMemberNoticeSender, useSilenceAll } from '../../features/Chat/customMessage';
import { useChatChannel } from '../../features/Chat/useChatChannel';
import { useParticipantPermission } from '../../features/Participants/participantData';
import { useAutoPlayDialog } from './hooks/useAutoPlayDialog';
import { useRoomExit } from './hooks/useRoomExit';
import { useClassroomNotices } from './hooks/useClassroomNotices';
import { useClassroomBoard } from './hooks/useClassroomBoard';
import { coursewareToolbarApps, useCoursewareList } from '../../features/EduTools/CoursewareList/useCoursewareList';
import './EducationViewPC.scss';

export interface EducationViewPCProps {
  /** Accepted so every scene view shares one signature; the topbar reads the room record. */
  roomName?: string;
  onLeave?: () => void;
  coursewareList?: CoursewareItem[];
}

const LOADING_KEYS: Partial<Record<RoomEntryPhase, string>> = {
  login: 'RoomEntry.LoggingIn',
  profile: 'Education.Entry.Preparing',
  joining: 'Education.Entry.Joining',
};

export function EducationViewPC(props: EducationViewPCProps) {
  const { onLeave, coursewareList } = props;
  const { t } = useI18n();
  const { uiConfig } = useUIConfig();

  const { phase } = useSyncExternalStore(roomEntry.subscribe, roomEntry.getSnapshot, roomEntry.getSnapshot);
  const hostRef = useRef<RoomKitProviderExpose | null>(null);
  const rootRef = useRef<ElementRef>({
    get current() {
      return hostRef.current?.context.root ?? null;
    },
  }).current;

  const classroom = useClassroom();
  const { isTeacher, classMode, isShareInMain, canToggleShareInMain, teacher, students, sharer } = classroom;
  // Mounted before the join runs, so tips catch events a late joiner receives.
  useClassroomNotices(classroom, { onLeave: () => onLeave?.() });
  useAutoPlayDialog();

  const loadingKey = LOADING_KEYS[phase];

  const [password, setPassword] = useState('');
  const [passwordErrorKey, setPasswordErrorKey] = useState('');

  // A wrong password sends the entry back to this phase with an `incorrect` challenge.
  useEffect(() => {
    if (phase !== 'password') {
      return;
    }
    setPassword('');
    setPasswordErrorKey(roomEntry.isPasswordIncorrect ? 'RoomEntry.WrongPassword' : '');
  }, [phase]);

  function onPasswordInput(value: string | number | null) {
    setPassword(String(value ?? '').replace(/\D/g, '').slice(0, 6));
    setPasswordErrorKey('');
  }

  function submitPassword() {
    if (!/^\d{6}$/.test(password)) {
      setPasswordErrorKey('RoomEntry.InvalidPassword');
      return;
    }
    roomEntry.submitPassword(password);
  }

  const { leaveRoom, endRoom } = useRoomExit();
  const [leaveMenuOpen, setLeaveMenuOpen] = useState(false);

  /** The teacher's card ends the class or steps out; the student's card leaves or stays. */
  const leaveCard = isTeacher
    ? {
      title: t('Education.Leave.TeacherTitle'),
      body: t('Education.Leave.TeacherBody'),
      secondary: t('Education.Leave.StepOut'),
      confirm: t('Education.Leave.TeacherConfirm'),
    }
    : {
      title: t('Education.Leave.StudentTitle'),
      body: t('Education.Leave.StudentBody'),
      secondary: t('Education.Leave.StudentCancel'),
      confirm: t('Education.Leave.StudentConfirm'),
    };

  async function exit(action: 'leave' | 'end') {
    setLeaveMenuOpen(false);
    await (action === 'end' ? endRoom() : leaveRoom());
    onLeave?.();
  }

  /** The teacher steps out of a class that keeps running; the student just closes the card. */
  function onLeaveSecondary() {
    if (isTeacher) {
      void exit('leave');
      return;
    }
    setLeaveMenuOpen(false);
  }

  const isSmall = classMode === ClassMode.Small;
  const { currentRoom } = useRoomState();
  const roomId = currentRoom?.roomId || '';
  const { isHostOrAdmin: canModerate } = useParticipantPermission();
  const { silenceAll, toggleSilenceAll } = useSilenceAll();

  const [chatOpen, setChatOpen] = useState(false);
  const chatUnread = useChatChannel({
    channel: isSmall && roomId && uiConfig.widgetVisible.RoomChatWidget !== false ? roomId : '',
    isActive: chatOpen,
  });
  const chatUnreadCountLabel = chatUnread > 99 ? '99+' : String(chatUnread);
  const chatUnreadLabel = !chatOpen && chatUnread > 0 ? chatUnreadCountLabel : '';
  const [chatPosition, setChatPosition] = useState<DragContainerPosition | null>(null);
  const [chatWidth, setChatWidth] = useState<number | null>(null);
  const [chatHeight, setChatHeight] = useState<number | null>(null);
  const chatResizeEdges: DragContainerEdge[] = [
    'top', 'right', 'bottom', 'left', 'top-right', 'bottom-right', 'bottom-left', 'top-left',
  ];
  const CHAT_MIN_WIDTH = 280;
  const CHAT_MIN_HEIGHT = 280;

  /** Docked at the bottom-right of the window. */
  function placeChatDefault(): void {
    const w = Math.min(320, window.innerWidth - 24);
    const h = Math.min(window.innerHeight * 0.68, 560);
    setChatWidth(w);
    setChatHeight(h);
    setChatPosition({
      x: Math.max(0, window.innerWidth - w - 10),
      y: Math.max(0, window.innerHeight - h - 66),
    });
  }

  useEffect(() => {
    if (!isSmall) {
      setChatOpen(false);
      return;
    }
    placeChatDefault();
    // Only the class mode decides: the same room keeps its docked chat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSmall]);

  /** The design toasts the operator on every class-wide silence flip that landed. */
  async function onToggleSilenceAll() {
    const next = !silenceAll;
    if (!await toggleSilenceAll()) {
      return;
    }
    TUIToast.success(t(next ? 'Education.Settings.ChatOffSelf' : 'Education.Settings.ChatOnSelf'));
  }
  const {
    failed: boardFailed,
    isScreenSharing,
    shareButton,
    retry: retryBoard,
    toggleScreenShare,
  } = useClassroomBoard(classroom, rootRef);
  const [coursewareOpen, setCoursewareOpen] = useState(false);
  const {
    rows: coursewareRows,
    open: openCourseware,
    addUploads,
  } = useCoursewareList(coursewareList ?? []);
  const { fullscreen, toggle: toggleFullscreen } = useFullscreen(rootRef);

  // Classroom events ride the chat group; wire them at view level.
  useMemberNoticeSender(EDU_CLASS_EVENT_ID);

  /** Keyed on the room owner, so the teacher's earlier lines keep the tag while they are away. */
  function isTeacherMessage(message: { from?: { userID?: string } }) {
    return Boolean(message.from?.userID) && message.from?.userID === currentRoom?.roomOwner?.userId;
  }

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('audio');
  const [rosterOpen, setRosterOpen] = useState(false);

  function openSettings(tab: SettingsTab = 'audio') {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }

  const swapLabel = t(isShareInMain ? 'Education.SwapBoard' : 'Education.SwapMain');

  return (
    <RoomKitProvider ref={hostRef} className="education-root" scene="education">
      <div className="education-view">
        {phase === 'idle' && (
          <>
            <header className="education-topbar">
              <div className="education-topbar-left">
                <CurrentEduRoomInfoPC />
                <LocalNetworkInfoPC />
              </div>

              <div className="education-topbar-right">
                <div className="education-topbar-group">
                  {uiConfig.widgetVisible.MicWidget !== false && <MicButton iconSize={16} caretDirection="down" />}
                  {uiConfig.widgetVisible.CameraWidget !== false && <CameraButton caretDirection="down" onOpenSetting={openSettings} />}
                  {isTeacher && uiConfig.widgetVisible.ScreenShareWidget !== false && (
                    <ToolbarButtonPC
                      label={shareButton.label}
                      icon={IconShare}
                      active={shareButton.active}
                      loading={shareButton.loading}
                      notice={shareButton.notice}
                      onClick={toggleScreenShare}
                    />
                  )}
                  {isTeacher && (
                    <ToolbarButtonPC
                      label={t('Education.Courseware.Title')}
                      icon={IconCloud}
                      active={coursewareOpen}
                      onClick={() => setCoursewareOpen(true)}
                    />
                  )}
                </div>
                <span className="education-topbar-divider" />
                <div className="education-topbar-group">
                  {uiConfig.widgetVisible.MemberWidget !== false && (
                    <ParticipantButtonPC
                      label={t('Education.Roster.Title')}
                      active={rosterOpen}
                      onClick={() => setRosterOpen(!rosterOpen)}
                    />
                  )}
                  {uiConfig.widgetVisible.SettingsWidget !== false && <SettingButtonPC active={settingsOpen} onClick={() => openSettings()} />}
                </div>
                <span className="education-topbar-divider" />
                <div className="education-topbar-group">
                  <ToolbarButtonPC
                    label={fullscreen ? t('Room.ExitFullscreen') : t('Room.Fullscreen')}
                    icon={IconFullscreen}
                    onClick={toggleFullscreen}
                  />
                  {/* Offset 8 drops the card onto the topbar's bottom edge (28px trigger in a 44px bar). */}
                  {uiConfig.widgetVisible.LeaveRoomWidget !== false && (
                    <TUIPopover
                      open={leaveMenuOpen}
                      placement="bottom-end"
                      offset={8}
                      padded={false}
                      onUpdateOpen={setLeaveMenuOpen}
                      contentSlot={(
                        /* Views own the exit flow: the teacher's secondary steps out, the student's just closes. */
                        <section className="education-leave-card" role="dialog" aria-label={leaveCard.title}>
                          <h3 className="education-leave-card-title">
                            {leaveCard.title}
                          </h3>
                          <p className="education-leave-card-body">
                            {leaveCard.body}
                          </p>
                          <div className="education-leave-card-actions">
                            <TUIButton size="sm" onClick={onLeaveSecondary}>
                              {leaveCard.secondary}
                            </TUIButton>
                            <TUIButton variant="danger" size="sm" onClick={() => exit(isTeacher ? 'end' : 'leave')}>
                              {leaveCard.confirm}
                            </TUIButton>
                          </div>
                        </section>
                      )}
                    >
                      <TUITooltip content={t('Education.Leave')} disabled={leaveMenuOpen} placement="bottom">
                        <button
                          className="education-leave"
                          type="button"
                          aria-label={t('Education.Leave')}
                          aria-haspopup="dialog"
                          aria-expanded={leaveMenuOpen}
                        >
                          <IconLeave size={16} />
                        </button>
                      </TUITooltip>
                    </TUIPopover>
                  )}
                </div>
              </div>
            </header>

            {/* The swap only moves the board and the teacher between grid areas, so neither
                the video element nor the board canvas is rebuilt. */}
            <main className={['education-workspace', isSmall ? 'is-small' : ''].join(' ')}>
              {isSmall && (
                <section className="education-stage-strip">
                  <div className="education-stage-strip-track">
                    <div className="education-tile">
                      <RoomParticipantView participant={teacher} streamType={VideoStreamType.Camera} lazyLoad={{ enable: false }}>
                        <EducationParticipantOverlay participant={teacher} role="teacher" faceSize={32} showSpeakingHalo />
                      </RoomParticipantView>
                    </div>
                    {students.map(student => (
                      <div key={student.userId} className="education-tile" data-trophy-landing={student.userId}>
                        <RoomParticipantView participant={student} streamType={VideoStreamType.Camera} lazyLoad={{ enable: false }}>
                          <EducationParticipantOverlay
                            participant={student}
                            role="student"
                            faceSize={32}
                            viewerIsTeacher={isTeacher}
                            showSpeakingHalo
                          />
                        </RoomParticipantView>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              <section className={['education-slot', isSmall || isShareInMain ? 'is-main' : 'is-side'].join(' ')}>
                <div className="education-board">
                  {sharer && (
                    <>
                      <div className="education-board-stream">
                        <RoomParticipantView
                          participant={sharer}
                          streamType={VideoStreamType.Screen}
                          fillMode={FillMode.Fit}
                          lazyLoad={{ enable: false }}
                        />
                      </div>
                      <WhiteboardView participant={sharer} streamType={VideoStreamType.Screen} />
                      {isScreenSharing && (
                        <span className="education-board-live">
                          <IconShare size={14} />
                          <span className="education-board-live-text">{t('RoomView.SharingScreen')}</span>
                        </span>
                      )}
                      {isTeacher && isShareInMain && uiConfig.widgetVisible.AnnotationWidget !== false && (
                        <div className="education-board-actions">
                          <AnnotationButton participant={sharer} streamType={VideoStreamType.Screen} toolBarApps={coursewareToolbarApps} />
                        </div>
                      )}
                    </>
                  )}
                  {!sharer && boardFailed && (
                    <div className="education-board-empty">
                      <span>{t('Education.BoardFailed')}</span>
                      <TUIButton size="sm" onClick={retryBoard}>
                        {t('Education.RetryBoard')}
                      </TUIButton>
                    </div>
                  )}
                  {!sharer && !boardFailed && (
                    <div className="education-board-empty">
                      {/* The art lives in the base icon pack; this view only sizes it. */}
                      <IconEduStageEmpty className="edu-stage-empty-art" />
                      <span className="education-board-empty-text">{t('Education.StageEmpty')}</span>
                    </div>
                  )}
                </div>
              </section>

              {!isSmall && (
                <section className={['education-slot', isShareInMain ? 'is-side' : 'is-main'].join(' ')}>
                  <div className="education-tile">
                    <RoomParticipantView
                      participant={teacher}
                      streamType={VideoStreamType.Camera}
                      fillMode={isShareInMain ? FillMode.Fill : FillMode.Fit}
                      lazyLoad={{ enable: false }}
                    >
                      <EducationParticipantOverlay participant={teacher} role="teacher" faceSize={isShareInMain ? 72 : 120} />
                    </RoomParticipantView>
                  </div>
                </section>
              )}

              {!isSmall && canToggleShareInMain && (
                <button
                  className="education-swap"
                  type="button"
                  title={swapLabel}
                  aria-label={swapLabel}
                  onClick={() => classroom.toggleShareInMain()}
                >
                  <IconEduSwap size={14} />
                </button>
              )}

              {!isSmall && (
                <section className="education-slot is-student" data-trophy-landing={students[0]?.userId || ''}>
                  <div className="education-tile">
                    <RoomParticipantView participant={students[0]} streamType={VideoStreamType.Camera} lazyLoad={{ enable: false }}>
                      <EducationParticipantOverlay
                        participant={students[0]}
                        role="student"
                        faceSize={72}
                        viewerIsTeacher={isTeacher}
                      />
                    </RoomParticipantView>
                  </div>
                </section>
              )}

              {!isSmall && uiConfig.widgetVisible.RoomChatWidget !== false && (
                <section className="education-chat">
                  <RoomChat
                    className="education-chat-body"
                    isHideOperator
                    isHideTimestamp
                    isHighlightOwner
                    isShowMemberNotice
                    isShowNewMessages
                    placeholder={t('Education.Chat.PlaceholderOnetoone')}
                    headerSlot={(
                      <header className="education-chat-head">
                        <strong className="education-chat-title">{t('Education.ChatTitle')}</strong>
                      </header>
                    )}
                    metaSlot={({ message }) => (isTeacherMessage(message)
                      ? <span className="education-chat-teacher-tag">{t('Education.Teacher')}</span>
                      : null)}
                  />
                </section>
              )}
            </main>

            {/* small: the class chat floats. The bar carries the title and mute-all;
                the notice card stays inside the chat panel. */}
            {isSmall && uiConfig.widgetVisible.RoomChatWidget !== false && (
              <>
                <button
                  className={['education-float-chat-fab', chatOpen ? 'is-open' : ''].join(' ')}
                  type="button"
                  aria-expanded={chatOpen}
                  aria-label={t('Education.ChatTitle')}
                  onClick={() => setChatOpen(!chatOpen)}
                >
                  <IconChat size={18} />
                  {chatUnreadLabel && <em className="education-float-chat-badge">{chatUnreadLabel}</em>}
                </button>
                <TUIDragContainer
                  className="education-float-chat"
                  style={{ display: chatOpen ? undefined : 'none' }}
                  boundary="window"
                  handle=".education-float-chat-bar"
                  ignore="button, a, label, input, textarea, select, [data-drag-ignore]"
                  edges={chatResizeEdges}
                  minWidth={CHAT_MIN_WIDTH}
                  minHeight={CHAT_MIN_HEIGHT}
                  padding={0}
                  resettable={false}
                  pinnable={false}
                  position={chatPosition}
                  width={chatWidth}
                  height={chatHeight}
                  onPositionChange={setChatPosition}
                  onWidthChange={setChatWidth}
                  onHeightChange={setChatHeight}
                >
                  <header className="education-float-chat-bar">
                    <div className="education-float-chat-bar-lead">
                      <strong className="education-float-chat-bar-title">{t('Education.ChatTitle')}</strong>
                    </div>
                    {canModerate && (
                      <label className="education-float-chat-bar-silence">
                        <span>{t('Education.Chat.SilenceAll')}</span>
                        <TUISwitch size="sm" modelValue={silenceAll} onChange={onToggleSilenceAll} />
                      </label>
                    )}
                    <button
                      className="education-float-chat-close"
                      type="button"
                      aria-label={t('Education.Chat.Close')}
                      onClick={() => setChatOpen(false)}
                    >
                      <IconClose size={12} />
                    </button>
                  </header>
                  <RoomChat
                    className="education-float-chat-body"
                    isActive={chatOpen}
                    isHideOperator
                    isHideTimestamp
                    isHighlightOwner
                    isShowMemberNotice
                    isShowNotice
                    canEditNotice={canModerate}
                    isShowNewMessages
                    placeholder={t('Education.Chat.Placeholder')}
                    metaSlot={({ message }) => (isTeacherMessage(message)
                      ? <span className="education-chat-teacher-tag">{t('Education.Teacher')}</span>
                      : null)}
                  />
                </TUIDragContainer>
              </>
            )}

            <SettingsDialogPC
              open={settingsOpen}
              activeTab={settingsTab}
              hiddenItems={isTeacher ? ['theme'] : ['theme', 'share']}
              onSelect={setSettingsTab}
              onClose={() => setSettingsOpen(false)}
            />
            <EduRoster open={rosterOpen} onUpdateOpen={setRosterOpen} showMuteAll={isSmall} />
            {isTeacher && (
              <CoursewareList
                open={coursewareOpen}
                rows={coursewareRows}
                onUpdateOpen={setCoursewareOpen}
                onOpenCourseware={(row) => {
                  void openCourseware(row);
                }}
                onUpload={addUploads}
              />
            )}
            {/* Scene-wide: the celebration plays even while the roster is closed. */}
            <Trophy />
          </>
        )}

        {loadingKey && (
          <div className="education-join-loading">
            <TUILoading variant="card" size="lg" tip={t(loadingKey)} />
          </div>
        )}
        <TUIDialog
          open={phase === 'password'}
          title={t('RoomEntry.PasswordTitle')}
          width="420px"
          confirmText={t('RoomEntry.Join')}
          cancelText={t('RoomEntry.Cancel')}
          closable={false}
          closeOnOverlay={false}
          onConfirm={submitPassword}
          onCancel={() => roomEntry.cancelPassword()}
          onUpdateOpen={(open) => {
            if (!open && phase === 'password') {
              roomEntry.cancelPassword();
            }
          }}
        >
          <TUIInput
            modelValue={password}
            type="password"
            showPassword
            maxlength={6}
            textAlign="center"
            autoFocus
            status={passwordErrorKey ? 'error' : 'default'}
            onUpdateModelValue={onPasswordInput}
            onEnter={submitPassword}
          />
          {passwordErrorKey && (
            <p className="education-join-error">
              {t(passwordErrorKey)}
            </p>
          )}
        </TUIDialog>
      </div>
    </RoomKitProvider>
  );
}

export default EducationViewPC;
