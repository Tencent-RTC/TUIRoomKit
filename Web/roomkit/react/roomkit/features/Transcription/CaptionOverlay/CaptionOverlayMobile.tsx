import type { KeyboardEvent } from 'react';
import { IconCapCloseMobile } from '../../../base';
import { useASRState } from '../useASRState';
import { useSubtitleViewState } from '../useSubtitleViewState';
import Subtitle from './Subtitle';
import { useSubtitleIdle } from './useSubtitleIdle';
import './CaptionOverlayMobile.scss';

export interface CaptionOverlayMobileProps {
  className?: string;
  onOpenTranscript?: () => void;
}

export function CaptionOverlayMobile(props: CaptionOverlayMobileProps) {
  const { className, onOpenTranscript } = props;
  const {
    hideCaptionOverlay,
    capViewOpen,
  } = useSubtitleViewState();
  const { targetLanguage, asrOn, captionDisplayMode } = useASRState();

  // Only side effects are consumed here: the intro hint auto-dismisses when
  // the idle timer fires while the overlay is open.
  useSubtitleIdle(Boolean(asrOn && capViewOpen));

  function openTranscript() {
    onOpenTranscript?.();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    openTranscript();
  }

  return (
    <div
      className={['caption-overlay-mobile', className].filter(Boolean).join(' ')}
      role="button"
      tabIndex={0}
      onClick={openTranscript}
      onKeyDown={onKeyDown}
    >
      <button
        className="caption-overlay-mobile-close"
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          hideCaptionOverlay();
        }}
      >
        <IconCapCloseMobile size={14} />
      </button>
      <Subtitle
        targetLanguage={targetLanguage}
        captionMode={captionDisplayMode}
        pinned={false}
        variant="mobile"
        stopped={!asrOn}
      />
    </div>
  );
}

export default CaptionOverlayMobile;
