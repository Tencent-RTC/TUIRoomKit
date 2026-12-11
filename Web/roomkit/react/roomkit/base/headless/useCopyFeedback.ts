import { useCallback, useEffect, useRef, useState } from 'react';

const COPY_RESET_MS = 1800;

export async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Mobile webviews and teleported popovers that lost document focus
      // reject the async API even inside a user gesture.
    }
  }
  const input = document.createElement('textarea');
  input.value = text;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.left = '-9999px';
  document.body.appendChild(input);
  input.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(input);
  if (!ok) {
    throw new Error('copy failed');
  }
}

/**
 * Copy feedback for copy buttons: a per-key copied flag that bounces back after
 * `resetMs`, and a failure flag the caller turns into its own message.
 * A change of `resetOn` clears both, e.g. when the room the fields belong to changes.
 */
export function useCopyFeedback(resetOn?: unknown) {
  const [copiedKeys, setCopiedKeys] = useState<ReadonlySet<string>>(() => new Set());
  const [isCopyFailed, setIsCopyFailed] = useState(false);
  const resetTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const resetTimers = resetTimersRef.current;
    return () => {
      resetTimers.forEach(clearTimeout);
      resetTimers.clear();
      setCopiedKeys(new Set());
      setIsCopyFailed(false);
    };
  }, [resetOn]);

  const copy = useCallback(async (key: string, text: string, resetMs = COPY_RESET_MS) => {
    if (!text) {
      return;
    }
    try {
      await copyTextToClipboard(text);
    } catch {
      setIsCopyFailed(true);
      return;
    }
    setIsCopyFailed(false);
    setCopiedKeys(prev => new Set(prev).add(key));
    const resetTimers = resetTimersRef.current;
    clearTimeout(resetTimers.get(key));
    resetTimers.set(key, setTimeout(() => {
      resetTimers.delete(key);
      setCopiedKeys((prev) => {
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }, resetMs));
  }, []);

  return { copiedKeys, isCopyFailed, copy };
}
