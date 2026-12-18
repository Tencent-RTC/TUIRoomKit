import { useRoomKitState } from '../../../../core/useRoomKitState';
import { useEffect, useRef, useState } from 'react';
import type { ComponentProps, CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { useLoginState } from 'tuikit-atomicx-react/room';
import {
  IconAlertCircle,
  IconClose,
  IconRefresh,
  RoomKitProvider,
  useI18n,
} from '../../../../base';
import ScheduledListPC from '../../../../features/Schedule/ScheduledListPC/ScheduledListPC';
import SchedulePanel from '../../../../features/Schedule/SchedulePanel/SchedulePanel';
import LocalPreview from './LocalPreview';
import JoinCard from './JoinCard';
import Topbar from './Topbar';
import './PreConferenceViewPC.scss';

const COMPACT_WIDTH = 950;

/** Meeting shape the ScheduledListPC edit callback hands back. */
type ScheduledMeeting = Parameters<NonNullable<ComponentProps<typeof ScheduledListPC>['onEdit']>>[0];

export interface PreConferenceViewProps {
  className?: string;
  style?: CSSProperties;
  previewSlot?: ReactNode;
  devicesSlot?: ReactNode;
  /** Prefills the join input, for example from an invite link. */
  defaultRoomId?: string;
  /** Shows the return-to-meeting prompt for this room. */
  resumeRoomId?: string;
  onCreate?: () => void;
  onJoin?: (roomId: string, password?: string) => void;
  onLogout?: () => void;
  onResumeDismiss?: () => void;
}

export function PreConferenceViewPC(props: PreConferenceViewProps) {
  const {
    className,
    style,
    previewSlot,
    devicesSlot,
    defaultRoomId,
    resumeRoomId,
    onCreate,
    onJoin,
    onLogout,
    onResumeDismiss,
  } = props;
  const { contactList } = useRoomKitState();
  const { t } = useI18n();
  const { loginUserInfo } = useLoginState();
  const displayUserName = loginUserInfo?.userName || loginUserInfo?.userId || '';
  const displayAvatarUrl = loginUserInfo?.avatarUrl || '';

  const showRefreshReturn = Boolean(resumeRoomId);
  const [roomInput, setRoomInput] = useState<string | number | null>(defaultRoomId || '');

  function dismissRefreshReturn() {
    setRoomInput('');
    onResumeDismiss?.();
  }

  const [viewNode, setViewNode] = useState<HTMLDivElement | null>(null);
  const [compact, setCompact] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState<ScheduledMeeting>();
  const [faultBannerKey, setFaultBannerKey] = useState<string>();
  // The document keydown listener is bound once and reads the current value.
  const previewOpenRef = useRef(previewOpen);
  previewOpenRef.current = previewOpen;

  function closePreview() {
    setPreviewOpen(false);
  }

  function onCloseKeydown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    event.preventDefault();
    closePreview();
  }

  useEffect(() => {
    function onKeydown(event: KeyboardEvent) {
      if (event.key === 'Escape' && previewOpenRef.current) {
        closePreview();
      }
    }
    document.addEventListener('keydown', onKeydown);
    return () => {
      document.removeEventListener('keydown', onKeydown);
    };
  }, []);

  // RoomKitProvider mounts this node only after it is ready, so the observer
  // has to follow the node instead of the first effect.
  useEffect(() => {
    if (!viewNode || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const node = viewNode;
    function measure() {
      const nextCompact = node.offsetWidth > 0 && node.offsetWidth < COMPACT_WIDTH;
      setCompact(nextCompact);
      if (!nextCompact) {
        setPreviewOpen(false);
      }
    }
    const resizeObserver = new ResizeObserver(() => {
      queueMicrotask(measure);
    });
    resizeObserver.observe(node);
    queueMicrotask(measure);
    return () => {
      resizeObserver.disconnect();
    };
  }, [viewNode]);

  function openSchedule(meeting?: ScheduledMeeting) {
    setEditingMeeting(meeting);
    setScheduleOpen(true);
  }

  return (
    <RoomKitProvider
      className={['preconference-root', className].filter(Boolean).join(' ')}
      style={style}
    >
      <div
        ref={setViewNode}
        className={[
          'preconference-view',
          compact ? 'is-compact' : '',
          compact && previewOpen ? 'is-preview-open' : '',
        ].filter(Boolean).join(' ')}
      >
        <Topbar
          userName={displayUserName}
          userId={loginUserInfo?.userId}
          avatarUrl={displayAvatarUrl}
          compact={compact}
          previewOpen={previewOpen}
          onLogout={() => onLogout?.()}
          onOpenPreview={() => setPreviewOpen(true)}
        />
        {faultBannerKey && (
          <div className="pre-fault-banner">
            <IconAlertCircle size={14} />
            <span>{t(faultBannerKey)}</span>
          </div>
        )}
        <main className="pre-main">
          {compact && previewOpen && (
            <div
              className="preview-backdrop"
              onClick={closePreview}
            />
          )}
          <div className="pre-grid">
            <section
              className="preview-card"
              aria-label={t('Preconference.PreviewRegion')}
            >
              <div
                className="preview-compact-close"
                role="button"
                tabIndex={0}
                aria-label={t('Preconference.ClosePreview')}
                onClick={closePreview}
                onKeyDown={onCloseKeydown}
              >
                <IconClose size={12} />
              </div>
              {previewSlot != null
                ? previewSlot
                : (!compact || previewOpen) && (
                  <LocalPreview
                    onBannerChange={setFaultBannerKey}
                  />
                )}
              {devicesSlot}
            </section>
            <div className="join-side">
              <div
                className={['join-stack', showRefreshReturn ? 'is-refresh-return' : ''].filter(Boolean).join(' ')}
              >
                <JoinCard
                  roomId={roomInput}
                  onUpdateRoomId={setRoomInput}
                  onCreate={() => onCreate?.()}
                  onSchedule={() => openSchedule()}
                  onJoin={roomId => onJoin?.(roomId)}
                />
                <section
                  className="refresh-return-card"
                  aria-label={t('RefreshReturn.Title')}
                >
                  <div className="refresh-return-head">
                    <div className="refresh-return-icon" aria-hidden="true">
                      <IconRefresh size={20} />
                    </div>
                    <div className="refresh-return-body">
                      <div className="refresh-return-title">
                        {t('RefreshReturn.Title')}
                      </div>
                      <div className="refresh-return-sub">
                        {t('RefreshReturn.Subtitle')}
                      </div>
                    </div>
                  </div>
                  <div className="refresh-return-actions">
                    <button
                      type="button"
                      className="refresh-return-btn"
                      onClick={dismissRefreshReturn}
                    >
                      {t('RefreshReturn.Cancel')}
                    </button>
                    <button
                      type="button"
                      className="refresh-return-btn is-primary"
                      onClick={() => onJoin?.(resumeRoomId!)}
                    >
                      {t('RefreshReturn.Confirm')}
                    </button>
                  </div>
                </section>
              </div>
              <ScheduledListPC
                onJoin={(roomId: string) => onJoin?.(roomId)}
                onEdit={meeting => openSchedule(meeting)}
              />
            </div>
          </div>
        </main>
        <SchedulePanel
          contactList={contactList}
          open={scheduleOpen}
          onUpdateOpen={setScheduleOpen}
          userName={displayUserName}
          meeting={editingMeeting}
          onScheduled={() => setEditingMeeting(undefined)}
        />
      </div>
    </RoomKitProvider>
  );
}

export default PreConferenceViewPC;
