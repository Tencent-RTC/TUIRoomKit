import type { ComponentType, ReactNode } from 'react';
import {
  IconContactsEmpty,
  IconNoResultEmpty,
  IconPickedEmpty,
  IconTranscriptListEmpty,
} from '../../icons';
import type { IconProps } from '../../icons';
import './index.scss';

export type EmptyStateKind = 'search' | 'contacts' | 'picked' | 'transcript';

const ART: Record<EmptyStateKind, ComponentType<IconProps>> = {
  search: IconNoResultEmpty,
  contacts: IconContactsEmpty,
  picked: IconPickedEmpty,
  transcript: IconTranscriptListEmpty,
};

export interface TUIEmptyStateProps {
  kind?: EmptyStateKind;
  title: string;
  /** Small art and text for dropdown menus. */
  compact?: boolean;
  /** Replaces the description line under the title. */
  desc?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function TUIEmptyState(props: TUIEmptyStateProps) {
  const { kind = 'search', title, compact = false, desc, children, className } = props;
  const Art = ART[kind];

  return (
    <div
      className={['rk-empty-state', compact ? 'is-compact' : '', className ?? ''].filter(Boolean).join(' ')}
      role="status"
    >
      <Art className="rk-empty-state-art" />
      <div className="rk-empty-state-title">
        {title}
      </div>
      {desc != null && (
        <div className="rk-empty-state-desc">
          {desc}
        </div>
      )}
      {children}
    </div>
  );
}

export default TUIEmptyState;
