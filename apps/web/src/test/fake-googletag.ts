import { vi } from 'vitest';

type Listener = (event: unknown) => void;

export function installFakeGoogletag() {
  const listeners = new Map<string, Set<Listener>>();
  const pubads = {
    addEventListener: vi.fn((name: string, listener: Listener) => {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name)?.add(listener);
    }),
    removeEventListener: vi.fn((name: string, listener: Listener) => {
      listeners.get(name)?.delete(listener);
    }),
  };
  const fake = {
    cmd: { push: (...commands: Array<() => void>) => commands.forEach((command) => command()) },
    pubads: () => pubads,
  };
  window.googletag = fake as unknown as typeof googletag;

  function emit(name: string, elementId: string, extra: Record<string, unknown> = {}) {
    const event = { slot: { getSlotElementId: () => elementId }, ...extra };
    listeners.get(name)?.forEach((listener) => listener(event));
  }

  return { pubads, emit, listenerCount: (name: string) => listeners.get(name)?.size ?? 0 };
}
