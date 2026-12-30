// null means wait for a readiness change. Zero means the home screen may render.
export function splashDelay(shownAt: number | null, now: number, ready: boolean) {
  if (shownAt === null || !ready) return null;
  return Math.max(0, 1500 - (now - shownAt));
}
