import { useEffect, useRef, useState } from 'react';
import {
  IconClose,
  IconSettings,
  IconTranscriptDoc,
  TUIDragContainer,
  TUIPopover,
  TUITooltip,
} from '../../../base';
import { useI18n } from '../../../i18n';
import { CAPTION_DOCK_EDGE_PADDING, MIN_CAPTION_DOCK_WIDTH } from '../constants';
import { useASRState } from '../useASRState';
import { useSubtitleViewState } from '../useSubtitleViewState';
import SubtitleSettings from '../TranscriptList/SubtitleSettings';
import { useCaptionDockChrome } from './useCaptionDockChrome';
import Subtitle from './Subtitle';
import './CaptionOverlay.scss';

export interface CaptionOverlayProps {
  transcriptOpen?: boolean;
  onToggleTranscript?: () => void;
}

export function CaptionOverlay(props: CaptionOverlayProps) {
  const { transcriptOpen, onToggleTranscript } = props;
  const { t } = useI18n();
  const {
    fontSize,
    dockPosition,
    setDockPosition,
    dockWidth,
    setDockWidth,
    hideCaptionOverlay,
  } = useSubtitleViewState();
  const {
    targetLanguage,
    asrOn,
    captionDisplayMode,
  } = useASRState();

  const [isHovered, setIsHovered] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  const isOverlayHeld = isSettingsOpen || isHovered || isInteracting;
  const {
    isStoppedHint,
    hasVisibleContent,
    showDockActions,
    isIdle,
    wake,
  } = useCaptionDockChrome(isOverlayHeld);

  function handleInteractionChange(interaction: { isDragging: boolean; isResizing: boolean }) {
    setIsInteracting(interaction.isDragging || interaction.isResizing);
  }

  function handlePointerEnter() {
    setIsHovered(true);
    wake();
  }

  // Opening the settings popover restarts the idle fade clock.
  const wakeRef = useRef(wake);
  wakeRef.current = wake;
  const settingsSeen = useRef(false);
  useEffect(() => {
    if (!settingsSeen.current) {
      settingsSeen.current = true;
      return;
    }
    if (isSettingsOpen) {
      wakeRef.current();
    }
  }, [isSettingsOpen]);

  // The popover hides along with the action strip.
  const actionsSeen = useRef(false);
  useEffect(() => {
    if (!actionsSeen.current) {
      actionsSeen.current = true;
      return;
    }
    if (!showDockActions) {
      setIsSettingsOpen(false);
    }
  }, [showDockActions]);

  return (
    <TUIDragContainer
      className={[
        'conference-caption',
        'cap-dock',
        isIdle || !hasVisibleContent ? 'cap-dock-idle' : '',
      ].filter(Boolean).join(' ')}
      boundary=".conference-stage"
      avoid=".conference-toolbar"
      padding={CAPTION_DOCK_EDGE_PADDING}
      minWidth={MIN_CAPTION_DOCK_WIDTH}
      position={dockPosition}
      onPositionChange={setDockPosition}
      width={dockWidth}
      onWidthChange={setDockWidth}
      onInteractionChange={handleInteractionChange}
      onPointerDown={wake}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={() => setIsHovered(false)}
    >
      <div className="cap-dock-body">
        <div className="cap-dock-handle" aria-hidden="true" />
        {showDockActions
          ? (
            <div
              className={[
                'cap-dock-actions',
                isOverlayHeld ? 'is-visible' : '',
              ].filter(Boolean).join(' ')}
            >
              <TUITooltip
                content={t('AITools.RealtimeMessageList')}
                placement="bottom"
                disabled={Boolean(transcriptOpen)}
              >
                <button
                  className={[
                    'cap-dock-action',
                    transcriptOpen ? 'is-active' : '',
                  ].filter(Boolean).join(' ')}
                  type="button"
                  aria-pressed={Boolean(transcriptOpen)}
                  onClick={() => onToggleTranscript?.()}
                >
                  <IconTranscriptDoc size={14} />
                </button>
              </TUITooltip>
              <TUIPopover
                open={isSettingsOpen}
                placement="top-end"
                padded={false}
                onUpdateOpen={setIsSettingsOpen}
                contentSlot={<SubtitleSettings />}
              >
                <TUITooltip
                  content={t('AITools.GroupSubtitle')}
                  placement="bottom"
                  disabled={isSettingsOpen}
                >
                  <button
                    className={[
                      'cap-dock-action',
                      isSettingsOpen ? 'is-active' : '',
                    ].filter(Boolean).join(' ')}
                    type="button"
                    aria-pressed={isSettingsOpen}
                  >
                    <IconSettings size={14} />
                  </button>
                </TUITooltip>
              </TUIPopover>
              <TUITooltip
                content={t('AITools.SubtitlesClose')}
                placement="bottom"
              >
                <button
                  className="cap-dock-action"
                  type="button"
                  onClick={hideCaptionOverlay}
                >
                  <IconClose size={14} />
                </button>
              </TUITooltip>
            </div>
          )
          : null}
        {(asrOn || isStoppedHint)
          ? (
            <Subtitle
              key={isStoppedHint ? 'stopped' : 'live'}
              targetLanguage={targetLanguage}
              captionMode={captionDisplayMode}
              fontSize={fontSize}
              pinned={isOverlayHeld}
              stopped={isStoppedHint}
            />
          )
          : null}
      </div>
    </TUIDragContainer>
  );
}

export default CaptionOverlay;
