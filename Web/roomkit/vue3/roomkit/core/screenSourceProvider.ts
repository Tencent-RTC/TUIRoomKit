import type { ScreenSourceProvider } from './types';

/**
 * App-level provider store, mirroring `interceptors.ts`: `RoomKit` owns the public setter
 * (validated, assertUsable) while features read it through `getScreenSourceProvider()`.
 * A provider is app configuration, so it does not clear with a room instance.
 */
let provider: ScreenSourceProvider | null = null;

export function setScreenSourceProvider(next: ScreenSourceProvider | null): void {
  provider = next;
}

export function getScreenSourceProvider(): ScreenSourceProvider | null {
  return provider;
}
