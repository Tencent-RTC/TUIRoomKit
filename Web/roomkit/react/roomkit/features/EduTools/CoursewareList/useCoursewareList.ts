import { useEffect, useMemo, useRef, useState } from 'react';
import { TUIToast, t } from '../../../base';
import type { CoursewareItem } from '../../../core/types';
import { useScreenShare } from '../../ScreenShare/useScreenShare';
import { useWhiteboardState } from '../../Whiteboard/WhiteboardState';
import type { WhiteboardToolbarApps, WhiteboardWindowState } from '../../Whiteboard/WhiteboardState';

export type CoursewareKind = 'ppt' | 'pdf' | 'img' | 'file';

const KIND_BY_EXT: Record<string, 'ppt' | 'pdf' | 'img'> = {
  ppt: 'ppt',
  pptx: 'ppt',
  pdf: 'pdf',
  png: 'img',
  jpg: 'img',
  jpeg: 'img',
  gif: 'img',
  webp: 'img',
  bmp: 'img',
  svg: 'img',
};

const TAG_BY_KIND: Record<CoursewareKind, string> = {
  ppt: 'PPT',
  pdf: 'PDF',
  img: 'IMG',
  file: 'FILE',
};

const PROVIDER_TYPE_BY_KIND: Partial<Record<CoursewareKind, 'ppt' | 'pdf' | 'image'>> = {
  ppt: 'ppt',
  pdf: 'pdf',
  img: 'image',
};

const WINDOW_ID_PREFIX = 'cw-';

export const coursewareBoardConfig = {
  maxWindows: 1,
  enableEvictWindow: true,
};

export const coursewareToolbarApps: WhiteboardToolbarApps = {
  pdf: false,
  ppt: false,
};

function windowIdOf(coursewareId: string): string {
  return WINDOW_ID_PREFIX + coursewareId.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 61);
}

export interface CoursewareRow {
  id: string;
  name: string;
  kind: CoursewareKind;
  tag: string;
  meta: string;
  pageLabel: string;
  sizeLabel: string;
  local: boolean;
  preview: string;
  source: string | File;
}

function sizeLabel(bytes: number): string {
  if (!bytes) {
    return '';
  }
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function extensionOf(file: CoursewareItem): string {
  const given = String(file.ext || '').trim().replace(/^\.+/, '').toLowerCase();
  if (given) {
    return given;
  }
  const segment = (file.url || '').split(/[?#]/, 1)[0].split('/').pop() || '';
  let name = segment;
  try {
    name = decodeURIComponent(segment);
  } catch {
    name = segment;
  }
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) {
    return '';
  }
  return name.slice(dot + 1).toLowerCase();
}

function toRow(file: CoursewareItem): CoursewareRow {
  const ext = extensionOf(file);
  const kind = KIND_BY_EXT[ext] ?? 'file';
  const pages = Number(file.totalPageCount);
  const size = Number(file.size);
  const pageLabel = Number.isFinite(pages) && pages > 0 ? t('Education.Courseware.PageCount', { n: pages }) : '';
  const sizeText = size > 0 ? sizeLabel(size) : '';
  return {
    id: String(file.coursewareId),
    name: file.name || '',
    kind,
    tag: ext ? TAG_BY_KIND[kind] : '',
    meta: [pageLabel, sizeText].filter(Boolean).join(' · '),
    pageLabel,
    sizeLabel: sizeText,
    local: false,
    preview: file.previewImageUrl || '',
    source: file.url || '',
  };
}

interface UploadedCourseware {
  id: string;
  name: string;
  kind: 'ppt' | 'pdf' | 'img';
  file: File;
  preview: string;
}

let uploadSeq = 0;

export interface CoursewareListApi {
  rows: CoursewareRow[];
  open: (row: CoursewareRow) => Promise<void>;
  addUploads: (picked: File[]) => void;
}

export function useCoursewareList(files: CoursewareItem[]): CoursewareListApi {
  const { isWhiteboardOn, updatePlugin, windowState } = useWhiteboardState();
  const { holder } = useScreenShare();
  const [uploadList, setUploadList] = useState<UploadedCourseware[]>([]);
  const holderRef = useRef(holder);
  const windowStateRef = useRef<WhiteboardWindowState | null>(windowState);
  const updatePluginRef = useRef(updatePlugin);
  const rowsRef = useRef<CoursewareRow[]>([]);
  const lastWindowRef = useRef<WhiteboardWindowState | null>(windowState);
  if (windowState) {
    lastWindowRef.current = windowState;
  }
  holderRef.current = holder;
  windowStateRef.current = windowState;
  updatePluginRef.current = updatePlugin;

  const rows = useMemo<CoursewareRow[]>(() => [
    ...uploadList.map(item => ({
      id: item.id,
      name: item.name,
      kind: item.kind,
      tag: TAG_BY_KIND[item.kind],
      meta: sizeLabel(item.file.size),
      pageLabel: '',
      sizeLabel: sizeLabel(item.file.size),
      local: true,
      preview: item.preview,
      source: item.file,
    })),
    ...files.map(toRow),
  ], [files, uploadList]);
  rowsRef.current = rows;

  const parkedRef = useRef<CoursewareRow | null>(null);
  const wasOnRef = useRef(false);
  useEffect(() => {
    const on = isWhiteboardOn;
    const wasOn = wasOnRef.current;
    wasOnRef.current = on;
    if (!on) {
      if (!wasOn) {
        return;
      }
      const currentWindow = windowStateRef.current;
      const state = currentWindow && currentWindow.windows.length > 0 ? currentWindow : lastWindowRef.current;
      const window = state?.windows.find(item => item.id === state.focused);
      const row = window && rowsRef.current.find(item => windowIdOf(item.id) === window.id);
      parkedRef.current = row && PROVIDER_TYPE_BY_KIND[row.kind] ? row : null;
      return;
    }
    if (!wasOn) {
      const saved = parkedRef.current;
      parkedRef.current = null;
      if (saved) {
        void restoreParked(saved);
      }
    }
  }, [isWhiteboardOn]);

  async function restoreParked(saved: CoursewareRow): Promise<void> {
    const providerType = PROVIDER_TYPE_BY_KIND[saved.kind];
    if (!providerType) {
      return;
    }
    const winId = windowIdOf(saved.id);
    try {
      await updatePluginRef.current({
        config: coursewareBoardConfig,
        window: {
          add: {
            id: winId,
            name: saved.name,
            enablePageBar: true,
            provider: { type: providerType, source: saved.source },
          },
        },
      });
      await updatePluginRef.current({ window: { focus: winId } });
    } catch (error) {
      console.warn('[RoomKit.education] Failed to restore courseware:', error);
    }
  }

  async function open(row: CoursewareRow): Promise<void> {
    const providerType = PROVIDER_TYPE_BY_KIND[row.kind];
    if (!providerType) {
      TUIToast.info(t('Education.Courseware.UnsupportedType'));
      return;
    }
    if (holderRef.current === 'local-screen') {
      TUIToast.warning(t('Education.Courseware.StopShareFirst'));
      return;
    }
    const winId = windowIdOf(row.id);
    const alreadyOpen = (windowStateRef.current?.windows ?? []).some(window => window.id === winId);
    try {
      if (alreadyOpen) {
        await updatePluginRef.current({ window: { focus: winId } });
      } else {
        await updatePluginRef.current({
          config: coursewareBoardConfig,
          window: {
            add: {
              id: winId,
              name: row.name,
              enablePageBar: true,
              provider: { type: providerType, source: row.source },
            },
          },
        });
      }
    } catch (error) {
      console.warn('[RoomKit.education] Failed to open courseware:', error);
      TUIToast.error(t('Education.Courseware.OpenFailed'));
    }
  }

  function addUploads(picked: File[]): void {
    const accepted: UploadedCourseware[] = [];
    picked.forEach((file) => {
      const ext = /\.([^./\\]+)$/.exec(file.name)?.[1]?.toLowerCase() ?? '';
      const kind = KIND_BY_EXT[ext];
      if (!kind) {
        TUIToast.info(t('Education.Courseware.UnsupportedType'));
        return;
      }
      uploadSeq += 1;
      accepted.push({
        id: `upload-${uploadSeq}`,
        name: file.name,
        kind,
        file,
        preview: kind === 'img' && typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '',
      });
    });
    if (accepted.length) {
      setUploadList(current => [...accepted, ...current]);
    }
  }

  const apiRef = useRef<CoursewareListApi | null>(null);
  if (!apiRef.current) {
    apiRef.current = {
      get rows() {
        return rowsRef.current;
      },
      open: row => open(row),
      addUploads: picked => addUploads(picked),
    };
  }
  return apiRef.current;
}
