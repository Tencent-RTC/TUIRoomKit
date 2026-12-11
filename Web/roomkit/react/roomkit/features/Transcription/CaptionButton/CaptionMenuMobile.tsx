import {
  IconCapPanelMobile,
  IconCcMobile,
  IconChevronRightMobile,
  IconInfo,
  IconTranscribeMobile,
  TUISwitch,
} from '../../../base';
import { useI18n } from '../../../i18n';
import { useCaptionEntryMenu } from './useCaptionEntryMenu';
import './CaptionMenuMobile.scss';

export interface CaptionMenuMobileProps {
  transcriptOpen: boolean;
  /** Vue passes this as a class fallthrough attribute; React accepts it explicitly. */
  className?: string;
  onTranscription?: () => void;
  onOpenTranscript?: () => void;
}

function markInert(node: HTMLSpanElement | null) {
  node?.setAttribute('inert', '');
}

export function CaptionMenuMobile(props: CaptionMenuMobileProps) {
  const { transcriptOpen, className, onTranscription, onOpenTranscript } = props;
  const { t } = useI18n();

  const {
    asrOn,
    canManageASR,
    showWaitHint,
    isCaptionChecked,
    captionDisabled,
    transcriptDisabled,
    run,
  } = useCaptionEntryMenu(
    transcriptOpen,
    () => onOpenTranscript?.(),
  );

  function onTranscriptionAction() {
    if (run('transcription')) {
      onTranscription?.();
    }
  }

  return (
    <div className={['caption-menu-mobile', className ?? ''].filter(Boolean).join(' ')}>
      {showWaitHint
        ? (
          <p className="caption-menu-hint">
            <IconInfo size={16} />
            <span>{t('AITools.WaitHost')}</span>
          </p>
        )
        : null}

      {canManageASR
        ? (
          <button
            className={['caption-menu-row', asrOn ? 'is-on' : ''].filter(Boolean).join(' ')}
            type="button"
            role="switch"
            aria-checked={asrOn}
            onClick={onTranscriptionAction}
          >
            <span className="caption-menu-icon">
              <IconTranscribeMobile size={18} />
            </span>
            <span className="caption-menu-main">
              <span className="caption-menu-label">{t('AITools.H5RoomTitle')}</span>
              <span className="caption-menu-desc">{t('AITools.H5RoomDesc')}</span>
            </span>
            <span className="caption-menu-switch" ref={markInert}>
              <TUISwitch modelValue={asrOn} size="h5" />
            </span>
          </button>
        )
        : null}

      <button
        className={['caption-menu-row', isCaptionChecked ? 'is-on' : ''].filter(Boolean).join(' ')}
        type="button"
        role="switch"
        aria-checked={isCaptionChecked}
        disabled={captionDisabled}
        onClick={() => run('caption')}
      >
        <span className="caption-menu-icon">
          <IconCcMobile size={18} />
        </span>
        <span className="caption-menu-main">
          <span className="caption-menu-label">{t('AITools.H5Live')}</span>
          <span className="caption-menu-desc">{t('AITools.H5LiveDesc')}</span>
        </span>
        <span className="caption-menu-switch" ref={markInert}>
          <TUISwitch modelValue={isCaptionChecked} size="h5" />
        </span>
      </button>

      <button
        className="caption-menu-row"
        type="button"
        disabled={transcriptDisabled}
        onClick={() => run('transcript')}
      >
        <span className="caption-menu-icon">
          <IconCapPanelMobile size={18} />
        </span>
        <span className="caption-menu-main">
          <span className="caption-menu-label">{t('AITools.RealtimeMessageList')}</span>
          <span className="caption-menu-desc">{t('AITools.H5ViewDesc')}</span>
        </span>
        <IconChevronRightMobile className="caption-menu-arrow" size={16} />
      </button>
    </div>
  );
}

export default CaptionMenuMobile;
