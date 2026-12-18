import { useRoomKitState } from '../../../core/useRoomKitState';
import { useEffect, useState } from 'react';
import { useRoomState } from 'tuikit-atomicx-react/room';
import {
  IconPhone,
  RoomKitProvider,
  TUIButton,
  TUIDialog,
  TUIInput,
  TUILoading,
  TUIMessageBox,
  TUIPopover,
  TUIPopup,
} from '../../../base';
import { useI18n } from '../../../i18n';
import { useRoomEntry } from '../../hooks/useRoomEntry';
import {
  AnnotationButtonMobile,
  CameraButtonMobile,
  CaptionConfirmDialog,
  CaptionEntryMobile,
  CaptionMenuMobile,
  CaptionOverlayMobile,
  CaptionSettingsMobile,
  ChatButtonMobile,
  CloudRecordingButtonMobile,
  CloudRecordingStatusMobile,
  CurrentRoomInfoMobile,
  LocalNetworkInfoMobile,
  MicButtonMobile,
  ParticipantButtonMobile,
  ParticipantListMobile,
  QualityMonitor,
  RoomChat,
  RoomViewMobile,
  SettingButtonMobile,
  SettingsDialogMobile,
  TranscriptListMobile,
  useASRState,
  useQualityMonitor,
  useSingleStageStream,
  useSubtitleViewState,
} from '../../../features';
import OverflowToolbarMobile from '../../../layouts/OverflowToolbarMobile';
import { useAutoPlayDialog } from './hooks/useAutoPlayDialog';
import { useRoomExit } from './hooks/useRoomExit';
import { useRoomTips } from './hooks/useRoomTips';
import './ConferenceViewMobile.scss';

export interface ConferenceViewMobileProps {
  roomName?: string;
  onLeave?: () => void;
}

function ConferenceQualityMonitor() {
  const metrics = useQualityMonitor();
  return <QualityMonitor {...metrics} mobile />;
}

export function ConferenceViewMobile(props: ConferenceViewMobileProps) {
  const { roomName = '', onLeave } = props;
  const { t } = useI18n();

  const {
    isEnteringRoom, isPasswordRequired, loadingKey, password, passwordErrorKey, onPasswordInput, submitPassword, cancelPassword,
  } = useRoomEntry();

  const uiConfig = useRoomKitState();
  const ParticipantViewUI = uiConfig.participantViewUI;
  const { currentRoom } = useRoomState();
  const [annotating, setAnnotating] = useState(false);
  // The share page's corner window follows the speaker, like the desktop mini window.
  const { speakerStream } = useSingleStageStream();
  const participantCount = currentRoom?.participantCount ?? 0;
  // Mounted before the join runs, so the recording notice catches the start event a late joiner receives.
  useRoomTips({ onLeave: () => onLeave?.() });
  useAutoPlayDialog();

  const { canEndRoom, leaveRoom, endRoom } = useRoomExit();
  const [leaveMenuOpen, setLeaveMenuOpen] = useState(false);

  async function exit(action: 'leave' | 'end') {
    setLeaveMenuOpen(false);
    if (action === 'end') {
      const confirmed = await TUIMessageBox.danger({
        title: t('Room.EndConfirmTitle'),
        message: t('Room.EndConfirmBody'),
        confirmText: t('Room.End'),
        cancelText: t('Cancel'),
        closable: false,
      });
      if (!confirmed) return;
    }
    await (action === 'end' ? endRoom() : leaveRoom());
    onLeave?.();
  }

  const [activePanel, setActivePanel] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [captionSettingsOpen, setCaptionSettingsOpen] = useState(false);
  const { isCaptionShown } = useASRState();
  const { capViewOpen } = useSubtitleViewState();

  useEffect(() => {
    if (activePanel !== 'transcript') {
      setCaptionSettingsOpen(false);
    }
  }, [activePanel]);

  function togglePanel(id: string) {
    setActivePanel(activePanel === id ? null : id);
  }

  function closePanel(id: string) {
    if (activePanel === id) {
      setActivePanel(null);
    }
  }

  return (
    <RoomKitProvider className="conference-mobile-root">
      <div className="conference-mobile">
        {!isEnteringRoom && (
          <>
            <header className="conference-mobile-topbar">
              <CurrentRoomInfoMobile shareLink={uiConfig.shareLink} roomName={roomName} />
              <LocalNetworkInfoMobile />
              <CloudRecordingStatusMobile />
              {uiConfig.widgetVisible.LeaveRoomWidget !== false && (
                <div className="conference-mobile-leave">
                  <TUIPopover
                    open={leaveMenuOpen}
                    disabled={!canEndRoom}
                    placement="bottom-end"
                    offset={10}
                    padded={false}
                    showArrow
                    onUpdateOpen={setLeaveMenuOpen}
                    contentSlot={(
                      <div className="conference-mobile-leave-menu" role="menu">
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
                      className={['conference-mobile-leave-trigger', leaveMenuOpen ? 'is-open' : ''].filter(Boolean).join(' ')}
                      variant="danger"
                      aria-label={leaveMenuOpen ? t('Room.Cancel') : t('Room.Leave')}
                      aria-haspopup={canEndRoom ? 'menu' : undefined}
                      aria-expanded={canEndRoom ? leaveMenuOpen : undefined}
                      onClick={() => {
                        if (!canEndRoom) {
                          void exit('leave');
                        }
                      }}
                      iconSlot={leaveMenuOpen ? undefined : <IconPhone className="conference-mobile-leave-icon" size={15} />}
                    >
                      {leaveMenuOpen ? t('Room.Cancel') : null}
                    </TUIButton>
                  </TUIPopover>
                </div>
              )}
            </header>

            <main className="conference-mobile-stage">
              <RoomViewMobile
                hideOverlay={Boolean(ParticipantViewUI)}
                shareLocked={annotating}
                pipParticipant={speakerStream?.participant}
                participantViewUISlot={ParticipantViewUI
                  ? ({ participant, streamType }) => (
                    <ParticipantViewUI participant={participant} streamType={streamType} />
                  )
                  : undefined}
              />
              {isCaptionShown && (
                <CaptionOverlayMobile
                  className="conference-mobile-caption"
                  onOpenTranscript={() => togglePanel('transcript')}
                />
              )}
            </main>

            <footer className="conference-mobile-toolbar">
              {uiConfig.widgetVisible.MicWidget !== false && <MicButtonMobile />}
              {uiConfig.widgetVisible.CameraWidget !== false && <CameraButtonMobile />}
              <OverflowToolbarMobile className="conference-mobile-toolbar-overflow">
                {uiConfig.widgetVisible.MemberWidget !== false && (
                  <ParticipantButtonMobile
                    active={activePanel === 'participants'}
                    onClick={() => togglePanel('participants')}
                  />
                )}
                {uiConfig.widgetVisible.RoomChatWidget !== false && (
                  <ChatButtonMobile
                    active={activePanel === 'chat'}
                    isChatActive={activePanel === 'chat'}
                    onClick={() => togglePanel('chat')}
                  />
                )}
                {uiConfig.widgetVisible.AIToolsWidget !== false && (
                  <CaptionEntryMobile
                    active={capViewOpen}
                    onClick={() => togglePanel('captions')}
                  />
                )}
                {uiConfig.widgetVisible.RecordingWidget !== false && <CloudRecordingButtonMobile />}
                {uiConfig.widgetVisible.AnnotationWidget !== false && <AnnotationButtonMobile onUpdateActive={setAnnotating} />}
                {uiConfig.widgetVisible.SettingsWidget !== false && <SettingButtonMobile onClick={() => setSettingsOpen(true)} />}
              </OverflowToolbarMobile>
            </footer>

            <TUIPopup
              open={activePanel === 'chat'}
              height="84%"
              title={t('Chat.Title')}
              onUpdateOpen={(open) => {
                if (!open) {
                  closePanel('chat');
                }
              }}
            >
              <RoomChat className="conference-mobile-panel" mobile isActive={activePanel === 'chat'} />
            </TUIPopup>
            <TUIPopup
              open={activePanel === 'participants'}
              height="84%"
              title={t('Participants.PanelCount', { count: participantCount })}
              onUpdateOpen={(open) => {
                if (!open) {
                  closePanel('participants');
                }
              }}
            >
              <ParticipantListMobile contactList={uiConfig.contactList} className="conference-mobile-panel" />
            </TUIPopup>
            <TUIPopup
              open={activePanel === 'captions'}
              height="auto"
              title={t('AITools.Entry')}
              onUpdateOpen={(open) => {
                if (!open) {
                  closePanel('captions');
                }
              }}
            >
              <CaptionMenuMobile
                className="conference-mobile-caption-menu"
                transcriptOpen={activePanel === 'transcript'}
                onTranscription={() => closePanel('captions')}
                onOpenTranscript={() => setActivePanel('transcript')}
              />
            </TUIPopup>
            <TUIPopup
              open={activePanel === 'transcript'}
              height="84%"
              title={t('AITools.RealtimeMessageList')}
              onUpdateOpen={(open) => {
                if (!open) {
                  closePanel('transcript');
                }
              }}
            >
              <TranscriptListMobile
                className="conference-mobile-panel"
                onOpenSettings={() => setCaptionSettingsOpen(true)}
              />
            </TUIPopup>
            <CaptionSettingsMobile open={captionSettingsOpen} onClose={() => setCaptionSettingsOpen(false)} />
            <CaptionConfirmDialog />

            <SettingsDialogMobile
              open={settingsOpen}
              qualityMonitor={ConferenceQualityMonitor}
              onClose={() => setSettingsOpen(false)}
            />
          </>
        )}

        {loadingKey && (
          <div className="conference-mobile-join-loading">
            <TUILoading variant="card" size="lg" tip={t(loadingKey)} />
          </div>
        )}
        <TUIDialog
          open={isPasswordRequired}
          title={t('RoomEntry.PasswordTitle')}
          width="420px"
          confirmText={t('RoomEntry.Join')}
          cancelText={t('RoomEntry.Cancel')}
          closable={false}
          closeOnOverlay={false}
          onConfirm={submitPassword}
          onClose={cancelPassword}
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
            <p className="conference-mobile-join-error">
              {t(passwordErrorKey)}
            </p>
          )}
        </TUIDialog>
      </div>
    </RoomKitProvider>
  );
}

export default ConferenceViewMobile;
