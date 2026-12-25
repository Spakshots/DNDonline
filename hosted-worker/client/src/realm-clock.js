// Server-aligned time for multiplayer deadlines, patrols and shared events.
// Local visual/day-night choices can still use Date.now().
export function realmNow(socket){const value=socket?.serverNow?.();return Number.isFinite(value)?value:Date.now()}
