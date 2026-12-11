import { onScopeDispose, reactive, ref, watch } from 'vue';
import type { WatchSource } from 'vue';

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
  if (!ok) throw new Error('copy failed');
}

/**
 * Copy feedback for copy buttons: a per-key copied flag that bounces back after
 * `resetMs`, and a failure flag the caller turns into its own message.
 * `resetOn` clears both, e.g. when the room the fields belong to changes.
 */
export function useCopyFeedback(resetOn?: WatchSource) {
  const copiedKeys = reactive(new Set<string>());
  const isCopyFailed = ref(false);
  const resetTimers = new Map<string, ReturnType<typeof setTimeout>>();

  async function copy(key: string, text: string, resetMs = COPY_RESET_MS) {
    if (!text) return;
    try {
      await copyTextToClipboard(text);
    } catch {
      isCopyFailed.value = true;
      return;
    }
    isCopyFailed.value = false;
    copiedKeys.add(key);
    clearTimeout(resetTimers.get(key));
    resetTimers.set(key, setTimeout(() => {
      copiedKeys.delete(key);
      resetTimers.delete(key);
    }, resetMs));
  }

  function reset() {
    resetTimers.forEach(clearTimeout);
    resetTimers.clear();
    copiedKeys.clear();
    isCopyFailed.value = false;
  }

  if (resetOn) watch(resetOn, reset);
  onScopeDispose(reset);

  return { copiedKeys, isCopyFailed, copy };
}
