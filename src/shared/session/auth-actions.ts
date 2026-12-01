type LogoutHandler = () => Promise<void>;

let registeredLogout: LogoutHandler | null = null;

export function registerLogoutHandler(handler: LogoutHandler | null) {
  registeredLogout = handler;
}

export async function performRegisteredLogout(): Promise<boolean> {
  if (!registeredLogout) return false;
  await registeredLogout();
  return true;
}
