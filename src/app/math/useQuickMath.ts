import { useSyncExternalStore } from "react";
const key = "noteboard.quickMath",
  listeners = new Set<() => void>();
let enabled = true;
try {
  enabled = localStorage.getItem(key) !== "off";
} catch {
  /* use in-memory preference */
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
export function useQuickMath() {
  return useSyncExternalStore(
    subscribe,
    () => enabled,
    () => true,
  );
}
export function toggleQuickMath() {
  enabled = !enabled;
  try {
    localStorage.setItem(key, enabled ? "on" : "off");
  } catch {
    /* session only */
  }
  listeners.forEach((fn) => fn());
}
