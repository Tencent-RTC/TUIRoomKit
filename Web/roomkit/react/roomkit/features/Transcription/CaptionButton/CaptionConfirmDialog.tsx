import { getPlatform } from '@tencentcloud/universal-api';
import { TUICheckbox, TUIDialog } from '../../../base';
import { useI18n } from '../../../i18n';
import { useASRState } from '../useASRState';
import './CaptionConfirmDialog.scss';

export function CaptionConfirmDialog() {
  const { t } = useI18n();
  const isPC = getPlatform() === 'pc';
  const {
    startConfirmVisible,
    stopConfirmVisible,
    showCaptionsOnStart,
    setShowCaptionsOnStart,
    submitStartASR,
    cancelStartASR,
    submitStopASR,
    cancelStopASR,
  } = useASRState();

  return (
    <>
      <TUIDialog
        open={startConfirmVisible}
        onUpdateOpen={cancelStartASR}
        title={t('AITools.ConfirmStartTitle')}
        width={420}
        closable={isPC}
        confirmText={t('AITools.ConfirmStartOk')}
        cancelText={t('AITools.Cancel')}
        onConfirm={() => {
          void submitStartASR();
        }}
      >
        <div className={['asr-confirm', !isPC ? 'is-h5' : ''].filter(Boolean).join(' ')}>
          <p className="asr-confirm-desc">{t('AITools.ConfirmStartDesc')}</p>
          <TUICheckbox
            modelValue={showCaptionsOnStart}
            onUpdateModelValue={setShowCaptionsOnStart}
          >
            {t('AITools.ConfirmStartShowCaptions')}
          </TUICheckbox>
        </div>
      </TUIDialog>

      <TUIDialog
        open={stopConfirmVisible}
        onUpdateOpen={cancelStopASR}
        width={420}
        closable={isPC}
        title={t('AITools.ConfirmStopTitle')}
        confirmText={t('AITools.ConfirmStopOk')}
        cancelText={t('AITools.ConfirmStopCancel')}
        onConfirm={() => {
          void submitStopASR();
        }}
      >
        <p className="asr-confirm-desc">{t('AITools.ConfirmStopDesc')}</p>
      </TUIDialog>
    </>
  );
}

export default CaptionConfirmDialog;
