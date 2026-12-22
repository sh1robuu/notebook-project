export type ActivityClock = { serverTime: number; observedAt: number };
export function serverClockNow(clock: ActivityClock, monotonicNow: number) {
  return clock.serverTime + Math.max(0, monotonicNow - clock.observedAt);
}
export function quizAccepting(
  state: string,
  deadline: string | null,
  clock: ActivityClock,
  monotonicNow: number,
) {
  return (
    state === "RUNNING" &&
    (!deadline || serverClockNow(clock, monotonicNow) < Date.parse(deadline))
  );
}
