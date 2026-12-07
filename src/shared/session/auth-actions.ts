import { useSyncExternalStore } from 'react';

type LogoutHandler = () => Promise<void>;
type NoticeSource = {
  read(): string | null;
  subscribe(listener: () => void): () => void;
};

let registeredLogout: LogoutHandler | null = null;
let registeredNotice: NoticeSource | null = null;
const sourceListeners = new Set<() => void>();

export function registerLogoutHandler(handler: LogoutHandler | null) {
  registeredLogout = handler;
}

export async function performRegisteredLogout(): Promise<boolean> {
  if (!registeredLogout) return false;
  await registeredLogout();
  return true;
}

export function registerAuthNoticeSource(source: NoticeSource | null) {
  registeredNotice = source;
  for (const listener of sourceListeners) listener();
}

export function useAuthNotice(): string | null {
  return useSyncExternalStore(
    (listener) => {
      sourceListeners.add(listener);
      const unsubscribe = registeredNotice?.subscribe(listener);
      return () => {
        sourceListeners.delete(listener);
        unsubscribe?.();
      };
    },
    () => registeredNotice?.read() ?? null,
    () => null,
  );
}
