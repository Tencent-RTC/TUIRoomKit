import './index.scss';

export interface TUISegmentedOption {
  value: string;
  label: string;
}

export interface TUISegmentedProps {
  className?: string;
  modelValue: string;
  options: TUISegmentedOption[];
  size?: 'sm' | 'md';
  /** Track fill. A CSS color, including `var(--token)`. Defaults to the muted surface. */
  track?: string;
  /** `soft` is the muted track. `outline` is the bordered surface plate, with tighter small items. */
  variant?: 'soft' | 'outline';
  ariaLabel?: string;
  onUpdateModelValue?: (value: string) => void;
}

export function TUISegmented({
  className,
  modelValue,
  options,
  size = 'md',
  track,
  variant = 'soft',
  ariaLabel,
  onUpdateModelValue,
}: TUISegmentedProps) {
  function select(value: string) {
    if (value !== modelValue) onUpdateModelValue?.(value);
  }

  return (
    <div
      className={['rk-segmented', `rk-segmented-${size}`, variant === 'outline' ? 'is-outline' : '', className ?? ''].filter(Boolean).join(' ')}
      style={track ? { background: track } : undefined}
      role="tablist"
      aria-label={ariaLabel}
    >
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          role="tab"
          className={['rk-segmented-item', option.value === modelValue ? 'is-active' : ''].filter(Boolean).join(' ')}
          aria-selected={option.value === modelValue}
          onClick={() => select(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export default TUISegmented;
