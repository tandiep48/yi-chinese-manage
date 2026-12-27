// lib/auth/openFresh.ts
// Leaves the page with a full load instead of a client-side navigation, so nothing the
// previous account loaded (state, caches, open sockets) survives. It also replaces the
// history entry: Back does not return to the page that was open.

export function openFresh(path: string): void {
  window.location.replace(path);
}
