import type { ButtonHTMLAttributes } from 'react';
import { IconCheck, IconCopy } from '../../icons';
import './index.scss';

export interface TUICopyButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** Swaps the copy icon for a check while the caller holds the copied state. */
  copied?: boolean;
  /** sm: 20px PC rows. lg: 26px H5 touch targets. */
  size?: 'sm' | 'lg';
  /** neutral: muted until hovered. brand: always tinted, for H5 sheets. */
  tone?: 'neutral' | 'brand';
}

export function TUICopyButton(props: TUICopyButtonProps) {
  const { copied = false, size = 'sm', tone = 'neutral', className, ...rest } = props;
  const iconSize = size === 'lg' ? 16 : 12;
  return (
    <button
      {...rest}
      className={[
        'rk-copy-button',
        `rk-copy-button-${size}`,
        `rk-copy-button-${tone}`,
        copied ? 'is-copied' : '',
        className ?? '',
      ].filter(Boolean).join(' ')}
      type="button"
    >
      {/* Distinct keys force a remount so the check pops in fresh. */}
      {copied
        ? <IconCheck key="check" className="rk-copy-button-check" size={iconSize} />
        : <IconCopy key="copy" size={iconSize} />}
    </button>
  );
}

export default TUICopyButton;
