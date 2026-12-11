import './TypingDots.scss';

export interface TypingDotsProps {
  className?: string;
}

export function TypingDots(props: TypingDotsProps) {
  const { className } = props;
  return (
    <span className={['typing-dots', className ?? ''].filter(Boolean).join(' ')} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}

export default TypingDots;
