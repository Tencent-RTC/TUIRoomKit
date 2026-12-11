import type { ButtonHTMLAttributes } from 'react';
import './index.scss';

export type TUIIconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'>;

export function TUIIconButton(props: TUIIconButtonProps) {
  const { className, children, ...rest } = props;
  return (
    <button
      {...rest}
      className={['rk-icon-button', className ?? ''].filter(Boolean).join(' ')}
      type="button"
    >
      {children}
    </button>
  );
}

export default TUIIconButton;
