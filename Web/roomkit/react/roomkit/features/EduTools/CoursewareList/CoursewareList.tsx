import { useRef, useState } from 'react';
import type { CSSProperties, DragEvent } from 'react';
import {
  IconClose,
  IconCoursewareEmpty,
  IconCoursewareUpload,
  IconSearch,
  TUIButton,
  TUIDialog,
  TUIInput,
  useI18n,
} from '../../../base';
import type { CoursewareKind, CoursewareRow } from './useCoursewareList';
import './CoursewareList.scss';

const FILE_BADGE: Record<CoursewareKind, string> = {
  ppt: 'PPT',
  pdf: 'PDF',
  img: 'IMG',
  file: 'FILE',
};

const bareStyle = {
  '--rk-dialog-padding': '0',
  '--rk-dialog-header-gap': '0',
  '--rk-dialog-footer-gap': '0',
} as CSSProperties;

export interface CoursewareListProps {
  open: boolean;
  rows: CoursewareRow[];
  onUpdateOpen: (open: boolean) => void;
  onOpenCourseware: (row: CoursewareRow) => void;
  onUpload: (files: File[]) => void;
}

export function CoursewareList(props: CoursewareListProps) {
  const { open, rows, onUpdateOpen, onOpenCourseware, onUpload } = props;
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const visibleRows = query ? rows.filter(row => row.name.toLowerCase().includes(query)) : rows;

  function openCourseware(row: CoursewareRow) {
    onUpdateOpen(false);
    onOpenCourseware(row);
  }

  function giveFiles(list: FileList | null | undefined) {
    const picked = [...(list ?? [])];
    if (picked.length) {
      onUpload(picked);
    }
  }

  function onDragOver(event: DragEvent) {
    if (![...(event.dataTransfer?.types ?? [])].includes('Files')) {
      return;
    }
    event.preventDefault();
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    giveFiles(event.dataTransfer?.files);
  }

  return (
    <TUIDialog
      open={open}
      width="min(840px, calc(100vw - 40px))"
      style={bareStyle}
      confirmText=""
      cancelText=""
      onUpdateOpen={onUpdateOpen}
      headerSlot={(
        <div className="courseware-list-head" onDragOver={onDragOver} onDrop={onDrop}>
          <h2 className="courseware-list-title">
            {t('Education.Courseware.ListTitle')}
          </h2>
          <TUIInput
            modelValue={search}
            className="courseware-list-search"
            size="sm"
            placeholder={t('Education.Courseware.Search')}
            clearable
            prefixSlot={<IconSearch size={13} />}
            onUpdateModelValue={value => setSearch(String(value ?? ''))}
          />
          <TUIButton
            className="courseware-list-upload"
            variant="primary"
            size="sm"
            iconSlot={<IconCoursewareUpload size={14} />}
            onClick={() => fileInputRef.current?.click()}
          >
            {t('Education.Courseware.Upload')}
          </TUIButton>
          <input
            ref={fileInputRef}
            className="courseware-list-file"
            type="file"
            multiple
            accept=".ppt,.pptx,.pdf,.png,.jpg,.jpeg,.gif,.webp,.svg"
            onChange={() => {
              giveFiles(fileInputRef.current?.files);
              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
          />
          <button className="courseware-list-close" type="button" onClick={() => onUpdateOpen(false)}>
            <IconClose size={12} />
          </button>
        </div>
      )}
    >
      <div
        className={['courseware-list-body', visibleRows.length ? '' : 'is-empty'].filter(Boolean).join(' ')}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        {visibleRows.length
          ? (
            <>
              <div className="courseware-list-columns">
                <span>{t('Education.Courseware.ColName')}</span>
                <span>{t('Education.Courseware.ColPages')}</span>
                <span>{t('Education.Courseware.ColSize')}</span>
                <span>{t('Education.Courseware.ColAction')}</span>
              </div>
              {visibleRows.map(row => (
                <div key={row.id} className="courseware-list-row" onClick={() => openCourseware(row)}>
                  <span className="courseware-file-badge" data-type={row.kind}>{FILE_BADGE[row.kind]}</span>
                  <div className="courseware-list-name">
                    <b title={row.name}>{row.name}</b>
                    {row.local && <span className="courseware-list-local">{t('Education.Courseware.LocalTag')}</span>}
                  </div>
                  <span className="courseware-list-cell">{row.pageLabel || '-'}</span>
                  <span className="courseware-list-cell">{row.sizeLabel || '-'}</span>
                  <button
                    className="courseware-list-open"
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openCourseware(row);
                    }}
                  >
                    {t('Education.Courseware.Open')}
                  </button>
                </div>
              ))}
            </>
          )
          : (
            <div className="courseware-list-empty">
              <IconCoursewareEmpty className="courseware-list-empty-art" />
              <span>{t(search ? 'Education.Courseware.NoMatch' : 'Education.Courseware.Empty')}</span>
            </div>
          )}
      </div>
    </TUIDialog>
  );
}

export default CoursewareList;
