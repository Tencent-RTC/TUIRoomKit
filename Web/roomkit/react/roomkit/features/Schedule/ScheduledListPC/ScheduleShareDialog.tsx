import type { RoomInfo } from 'tuikit-atomicx-react/room';
import { IconCheck, IconCopy, TUIButton, TUIDialog } from '../../../base';
import { useI18n } from '../../../i18n';
import { useScheduleShare } from '../useScheduleDetail';
import './ScheduleShareDialog.scss';

export interface ScheduleShareDialogProps {
  open: boolean;
  meeting?: RoomInfo | null;
  mode?: 'invite' | 'success' | 'detail';
  hostName?: string;
  onUpdateOpen?: (open: boolean) => void;
}

export function ScheduleShareDialog(props: ScheduleShareDialogProps) {
  const { open, meeting, onUpdateOpen } = props;
  const { t } = useI18n();
  const {
    copiedFieldKey, mode, title, detailFields, copyFields, attendeeNamesText, attendeeCountText, attendeeNamesTitle, copyField, copyAll,
  } = useScheduleShare(props);

  return (
    <TUIDialog
      open={open}
      title={title}
      width="420px"
      confirmText=""
      cancelText=""
      closable
      closeOnOverlay
      onUpdateOpen={value => onUpdateOpen?.(value)}
      footerSlot={mode !== 'detail'
        ? (
          <TUIButton className="cal-share-copy-all" variant="primary" block onClick={copyAll}>
            {copiedFieldKey === 'all' ? t('Schedule.ShareCopied') : t('Schedule.ShareCopyAll')}
          </TUIButton>
        )
        : undefined}
    >
      {meeting && (
        <div className={['cal-share-card', mode === 'detail' ? 'is-detail' : ''].filter(Boolean).join(' ')}>
          {detailFields.map(field => (
            <div key={field.label} className="cal-share-row">
              <div className="cal-share-label">{field.label}</div>
              <div className="cal-share-value">{field.value}</div>
            </div>
          ))}
          {copyFields.map(field => (
            <div key={field.key} className="cal-share-row">
              <div className="cal-share-label">{field.label}</div>
              <div className="cal-share-value-row">
                <div className={['cal-share-value', field.key === 'link' ? 'cal-share-link' : ''].filter(Boolean).join(' ')}>
                  {field.value}
                </div>
                <TUIButton
                  className={['cal-share-copy', copiedFieldKey === field.key ? 'is-copied' : ''].filter(Boolean).join(' ')}
                  variant="ghost"
                  size="sm"
                  title={field.copyLabel}
                  aria-label={field.copyLabel}
                  onClick={() => void copyField(field.key, field.value)}
                >
                  {copiedFieldKey === field.key ? <IconCheck size={12} /> : <IconCopy size={12} />}
                </TUIButton>
              </div>
            </div>
          ))}
          {mode === 'detail' && (
            <div className="cal-share-row">
              <div className="cal-share-label">{t('Schedule.ShareAttendees')}</div>
              <div className="cal-share-value cal-share-people-wrap">
                <span
                  className={['cal-share-people', !attendeeNamesText ? 'is-empty' : ''].filter(Boolean).join(' ')}
                  title={attendeeNamesTitle}
                >
                  {attendeeNamesText || t('Schedule.NoScheduledMembers')}
                </span>
                <span className="cal-share-people-count">{attendeeCountText}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </TUIDialog>
  );
}

export default ScheduleShareDialog;
