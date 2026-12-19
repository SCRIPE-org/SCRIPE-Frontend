// The auth guard can temporarily replace the outlet during a successful
// login. A second mount within that visit must not discard the new principal.
// Only a committed navigation away ends the visit. A reload starts a new one.
export function createLoginVisit() {
  let cleaned = false;
  return {
    enter(cleanup: () => void) {
      if (cleaned) return;
      cleanup();
      cleaned = true;
    },
    resolved(pathname: string) {
      if (pathname.replace(/\/+$/, "") !== "/login") cleaned = false;
    },
  };
}

export const loginVisit = createLoginVisit();
