/** Cancellation travels as a platform AbortError so every caller can share one predicate. */
export function createEntryAbortError(): DOMException {
  return new DOMException('Room entry was cancelled.', 'AbortError');
}

export function isAbortError(value: unknown): boolean {
  return value instanceof DOMException && value.name === 'AbortError';
}
