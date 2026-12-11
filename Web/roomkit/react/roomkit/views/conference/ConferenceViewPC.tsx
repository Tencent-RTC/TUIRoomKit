import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { useLoginState, useRoomState } from 'tuikit-atomicx-react/room';
import {
  IconMembers,
  IconChat,
  IconAITranscription,
  IconPhone,
  IconPipEmpty,
  RoomKitProvider,
  TUIAvatar,
  TUIButton,
  TUIDialog,
  TUIInput,
  TUILoading,
  TUIPopover,
  useFullscreen,
  useUIConfig,
} from '../../base';
import type { RoomKitProviderExpose } from '../../base';
import type { ElementRef } from '../../base/headless/types';
import { useI18n } from '../../i18n';
import { roomEntry } from '../../core/session';
import type { RoomEntryPhase } from '../../core/session';
import {
  AnnotationButton,
  CameraButton,
  CaptionButton,
  CaptionOverlay,
  ChatButtonPC,
  CloudRecordingButtonPC,
  CloudRecordingStatusPC,
  CurrentRoomInfoPC,
  LayoutButton,
  LocalNetworkInfoPC,
  MicButton,
  MiniWindow,
  isPictureInPictureSupported,
  ParticipantButtonPC,
  ParticipantListPC,
  RoomChat,
  RoomViewPC,
  ScreenShareButton,
  SettingButtonPC,
  SettingsDialogPC,
  TranscriptList,
  useASRState,
  WhiteboardButton,
  WhiteboardView,
} from '../../features';
import type { SettingsTab } from '../../features';
import type { MiniWindowExpose } from '../../features/MiniWindow/MiniWindow';
import OverflowToolbarPC from '../../layouts/OverflowToolbarPC';
import RoomSidePanelPC from '../../layouts/RoomSidePanelPC/RoomSidePanelPC';
import type { RoomSidePanelPCExpose, SidePanelTab } from '../../layouts/RoomSidePanelPC/RoomSidePanelPC';
import { useAutoPlayDialog } from './hooks/useAutoPlayDialog';
import { useConferenceSize } from './hooks/useConferenceSize';
import { useRoomExit } from './hooks/useRoomExit';
import { useRoomLayoutState } from './hooks/useRoomLayoutState';
import { useRoomTips } from './hooks/useRoomTips';
import './ConferenceViewPC.scss';

export interface ConferenceViewPCProps {
  /** Accepted so both platform views share one signature; the PC topbar reads the room record. */
  roomName?: string;
  onLeave?: () => void;
  panelSlot?: (scope: { activeId: string | null; opened: string[] }) => ReactNode;
}

export function ConferenceViewPC(props: ConferenceViewPCProps) {
  const { onLeave, panelSlot } = props;
  const { t } = useI18n();

  const { phase } = useSyncExternalStore(roomEntry.subscribe, roomEntry.getSnapshot, roomEntry.getSnapshot);
  const hostRef = useRef<RoomKitProviderExpose | null>(null);
  const rootRef = useMemo<ElementRef>(() => ({
    get current() {
      return hostRef.current?.context.root ?? null;
    },
  }), []);

  const { layoutTemplate, stageStream, setLayoutTemplate, handleStreamDoubleClick } = useRoomLayoutState();
  const { uiConfig } = useUIConfig();
  const ParticipantViewUI = uiConfig.participantViewUI;
  const { currentRoom } = useRoomState();
  const participantCount = currentRoom?.participantCount ?? 0;
  // Mounted before the join runs, unlike the meeting chrome below, which is what the
  // recording notice inside needs to catch the start event a late joiner receives.
  useRoomTips({ onLeave: () => onLeave?.() });
  useAutoPlayDialog();

  const LOADING_KEYS: Partial<Record<RoomEntryPhase, string>> = {
    login: 'RoomEntry.LoggingIn',
    profile: 'RoomEntry.Preparing',
    joining: 'RoomEntry.Joining',
  };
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

  const { canEndRoom, leaveRoom, endRoom } = useRoomExit();
  const [leaveMenuOpen, setLeaveMenuOpen] = useState(false);

  async function exit(action: 'leave' | 'end') {
    setLeaveMenuOpen(false);
    await (action === 'end' ? endRoom() : leaveRoom());
    onLeave?.();
  }

  const { loginUserInfo } = useLoginState();
  const localUserName = loginUserInfo?.userName || loginUserInfo?.userId || '';

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('audio');

  function openSettings(tab: SettingsTab = 'audio') {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }

  const { size } = useConferenceSize(rootRef);
  const { fullscreen, toggle: toggleFullscreen } = useFullscreen(rootRef);

  const miniViewRef = useRef<MiniWindowExpose | null>(null);
  // While the meeting plays in the system window, the stage gives way to a placeholder so the
  // two never show the same picture side by side.
  const [isStageInPip, setIsStageInPip] = useState(false);
  // Without Document PiP there is nowhere useful to minimize to, so the menu entry stays hidden.
  const [pipSupported] = useState(() => isPictureInPictureSupported());

  const { isCaptionShown } = useASRState();

  const PANEL_TABS: SidePanelTab[] = [
    { id: 'chat', label: t('Room.ChatPanel'), icon: IconChat },
    { id: 'participants', label: t('Participants.PanelCount', { count: participantCount }), icon: IconMembers },
    { id: 'transcript', label: t('AITools.RealtimeMessageList'), icon: IconAITranscription },
  ];

  const sidePanelRef = useRef<RoomSidePanelPCExpose | null>(null);
  const [openedPanels, setOpenedPanels] = useState<string[]>([]);
  const [activePanel, setActivePanel] = useState<string | null>(null);

  /**
   * The caption menu's transcript action is labelled by state ("关闭文字转写" /
   * "显示文字转写"), so the behaviour must always match the label: when the
   * panel is open — even while another tab is active — the action CLOSES it.
   * `toggle()` cannot do that: with another tab active it would focus the
   * transcript tab instead of closing it.
   */
  function toggleTranscriptPanel() {
    if (openedPanels.includes('transcript')) {
      sidePanelRef.current?.close('transcript');
      return;
    }
    sidePanelRef.current?.open('transcript');
  }

  function renderPanels(activeId: string | null): ReactNode {
    if (panelSlot) {
      return panelSlot({ activeId, opened: openedPanels });
    }
    return (
      <>
        {openedPanels.includes('chat') && (
          <RoomChat
            style={{ display: activeId === 'chat' ? undefined : 'none' }}
            isActive={activeId === 'chat'}
          />
        )}
        {openedPanels.includes('participants') && (
          <ParticipantListPC
            style={{ display: activeId === 'participants' ? undefined : 'none' }}
          />
        )}
        {openedPanels.includes('transcript') && (
          <TranscriptList
            style={{ display: activeId === 'transcript' ? undefined : 'none' }}
          />
        )}
      </>
    );
  }

  return (
    <RoomKitProvider ref={hostRef} className="conference-root">
      <div className="conference-view">
        {phase === 'idle' && (
          <>
            <header className="conference-topbar">
              <div className="conference-topbar-left">
                <CurrentRoomInfoPC narrow={size === 'thin'} />
                <LocalNetworkInfoPC />
                <CloudRecordingStatusPC />
              </div>

              <div className="conference-topbar-right">
                <LayoutButton layoutTemplate={layoutTemplate} onUpdateLayoutTemplate={setLayoutTemplate} />
                {localUserName && (
                  <div className="conference-user">
                    <TUIAvatar size={20} src={loginUserInfo?.avatarUrl} alt={localUserName} />
                    <span className="conference-user-name" title={localUserName}>{localUserName}</span>
                  </div>
                )}
              </div>
            </header>

            <main className="conference-body">
              <section className={['conference-stage', size === 'wide' && openedPanels.length > 0 ? 'conference-stage-docked' : ''].filter(Boolean).join(' ')}>
                {/* Unmounted, not hidden: a hidden stage still holds the share's view, and the SDK binds an annotation to the first one. */}
                {!isStageInPip && (
                  <RoomViewPC
                    layoutTemplate={layoutTemplate}
                    stageStream={stageStream}
                    hideOverlay={Boolean(ParticipantViewUI)}
                    onStreamDoubleClick={handleStreamDoubleClick}
                    participantViewUISlot={({ participant, streamType, tileRole }) => (
                      <>
                        <WhiteboardView participant={participant} streamType={streamType} />
                        {ParticipantViewUI && <ParticipantViewUI participant={participant} streamType={streamType} />}
                        {/* A thumbnail is too small to draw on; the room holds the stage while annotating. */}
                        {tileRole === 'stage' && (
                          <div className="conference-share-actions">
                            {uiConfig.widgetVisible.AnnotationWidget !== false && <AnnotationButton participant={participant} streamType={streamType} />}
                          </div>
                        )}
                      </>
                    )}
                  />
                )}
                {isStageInPip && (
                  <div className="conference-pip-holder">
                    <IconPipEmpty className="conference-pip-holder-art" />
                    <div className="conference-pip-holder-title">{t('Room.PipHolderTitle')}</div>
                    <div className="conference-pip-holder-desc">{t('Room.PipHolderDesc')}</div>
                    <TUIButton className="conference-pip-holder-back" variant="ghost" onClick={() => miniViewRef.current?.restore()}>
                      {t('Room.PipBringBack')}
                    </TUIButton>
                  </div>
                )}
                {isCaptionShown && (
                  <CaptionOverlay
                    transcriptOpen={openedPanels.includes('transcript')}
                    onToggleTranscript={() => sidePanelRef.current?.toggle('transcript')}
                  />
                )}

                <div className="conference-toolbar">
                  {uiConfig.widgetVisible.MicWidget !== false && <MicButton />}
                  {uiConfig.widgetVisible.CameraWidget !== false && <CameraButton onOpenSetting={openSettings} />}

                  <OverflowToolbarPC
                    className="conference-toolbar-overflow"
                    fullscreen={fullscreen}
                    minimizable={pipSupported}
                    onMinimize={() => miniViewRef.current?.minimize()}
                    onFullscreen={toggleFullscreen}
                  >
                    {uiConfig.widgetVisible.MemberWidget !== false && (
                      <ParticipantButtonPC
                        active={openedPanels.includes('participants')}
                        onClick={() => sidePanelRef.current?.toggle('participants')}
                      />
                    )}
                    {uiConfig.widgetVisible.RoomChatWidget !== false && (
                      <ChatButtonPC
                        active={openedPanels.includes('chat')}
                        isChatActive={activePanel === 'chat'}
                        onClick={() => sidePanelRef.current?.toggle('chat')}
                      />
                    )}
                    {uiConfig.widgetVisible.ScreenShareWidget !== false && (
                      <ScreenShareButton>
                        {uiConfig.widgetVisible.WhiteboardWidget !== false && <WhiteboardButton />}
                      </ScreenShareButton>
                    )}
                    {uiConfig.widgetVisible.RecordingWidget !== false && <CloudRecordingButtonPC />}
                    {uiConfig.widgetVisible.AIToolsWidget !== false && (
                      <CaptionButton
                        active={isCaptionShown || openedPanels.includes('transcript')}
                        transcriptOpen={openedPanels.includes('transcript')}
                        onToggleTranscript={toggleTranscriptPanel}
                      />
                    )}
                    {uiConfig.widgetVisible.SettingsWidget !== false && <SettingButtonPC active={settingsOpen} onClick={() => openSettings()} />}
                  </OverflowToolbarPC>

                  {uiConfig.widgetVisible.LeaveRoomWidget !== false && (
                    <TUIPopover
                      open={leaveMenuOpen}
                      disabled={!canEndRoom}
                      placement="top-end"
                      offset={14}
                      padded={false}
                      showArrow
                      onUpdateOpen={setLeaveMenuOpen}
                      contentSlot={(
                        <div className="conference-leave-menu" role="menu">
                          <TUIButton variant="danger" block role="menuitem" onClick={() => exit('end')}>
                            {t('Room.End')}
                          </TUIButton>
                          <TUIButton variant="ghost" block role="menuitem" onClick={() => exit('leave')}>
                            {t('Room.Leave')}
                          </TUIButton>
                        </div>
                      )}
                    >
                      <TUIButton
                        className={['conference-leave', leaveMenuOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
                        variant="danger"
                        aria-label={leaveMenuOpen ? t('Room.Cancel') : t('Room.Leave')}
                        aria-haspopup={canEndRoom ? 'menu' : undefined}
                        aria-expanded={canEndRoom ? leaveMenuOpen : undefined}
                        onClick={() => {
                          if (!canEndRoom) {
                            void exit('leave');
                          }
                        }}
                        iconSlot={leaveMenuOpen ? undefined : <IconPhone className="conference-leave-icon" size={22} />}
                      >
                        {leaveMenuOpen ? t('Room.Cancel') : null}
                      </TUIButton>
                    </TUIPopover>
                  )}
                </div>
              </section>

              <RoomSidePanelPC
                ref={sidePanelRef}
                className={[
                  'conference-side-panel',
                  size !== 'wide' ? 'conference-side-panel-floating' : '',
                  !openedPanels.length ? 'is-closed' : '',
                ].filter(Boolean).join(' ')}
                tabs={PANEL_TABS}
                opened={openedPanels}
                activeId={activePanel}
                onUpdateOpened={setOpenedPanels}
                onUpdateActiveId={setActivePanel}
              >
                {({ activeId }) => renderPanels(activeId)}
              </RoomSidePanelPC>
            </main>

            <SettingsDialogPC
              open={settingsOpen}
              activeTab={settingsTab}
              onSelect={setSettingsTab}
              onClose={() => setSettingsOpen(false)}
            />

            <MiniWindow ref={miniViewRef} onPipChange={setIsStageInPip} />
          </>
        )}

        {loadingKey && (
          <div className="conference-join-loading">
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
            <p className="conference-join-error">
              {t(passwordErrorKey)}
            </p>
          )}
        </TUIDialog>
      </div>
    </RoomKitProvider>
  );
}

export default ConferenceViewPC;
