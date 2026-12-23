import type { Field, Frame, Values } from "../types.ts";
export const rad = Math.PI / 180,
  tau = 2 * Math.PI;
export function field(
  key: string,
  label: string,
  unit: string,
  min: number,
  max: number,
  step: number,
  initial: number,
): Field {
  return { key, label, unit, min, max, step, initial };
}
export function choice(
  key: string,
  label: string,
  options: string[],
  initial = 0,
) {
  return {
    ...field(key, label, "", 0, options.length - 1, 1, initial),
    options,
  };
}
export function read(label: string, value: number | string, unit = "") {
  return { label, value, unit };
}
export function graph(
  y: string,
  end: number,
  t: number,
  fn: (v: number) => number,
  x = "t (s)",
  start = 0,
): Frame["graph"] {
  const points: [number, number][] = [];
  for (let i = 0; i <= 240; i++) {
    const a = start + ((end - start) * i) / 240;
    points.push([a, fn(a)]);
  }
  return { x, y, points, cursor: [t, fn(t)] };
}
export function motionState({ mode, height, speed, angle, g, a, x0 }: Values) {
  const airborne = mode >= 2 && mode <= 4,
    vy = mode === 4 ? speed * Math.sin(angle * rad) : 0,
    vx =
      mode === 2
        ? 0
        : mode === 4
          ? angle === 90
            ? 0
            : speed * Math.cos(angle * rad)
          : speed;
  const ax = mode === 1 || mode === 5 ? a : 0,
    ay = airborne ? -g : 0,
    h = airborne ? height : 0;
  const end = airborne
    ? (vy + Math.sqrt(vy * vy + 2 * g * h)) / g
    : mode === 5
      ? Math.min(6, -vx / ax)
      : 6;
  function at(time: number) {
    const t = Math.max(0, Math.min(end, time));
    return {
      x: x0 + (vx + 0.5 * ax * t) * t,
      y: airborne && t >= end ? 0 : h + (vy + 0.5 * ay * t) * t,
      vx: mode === 5 ? Math.max(0, vx + ax * t) : vx + ax * t,
      vy: vy + ay * t,
      t,
    };
  }
  return { at, end, ax, ay, airborne };
}
export function slope({ angle, mass, g, force, muS, muK }: Values) {
  const theta = angle * rad,
    weight = mass * g,
    normal = weight * Math.cos(theta),
    parallel = weight * Math.sin(theta),
    drive = force - parallel;
  const rest = Math.abs(drive) <= muS * normal + 1e-12;
  const friction = rest ? -drive : -Math.sign(drive) * muK * normal,
    a = (drive + friction) / mass;
  const end = rest ? 6 : Math.min(12, Math.sqrt(8 / Math.abs(a)));
  return {
    theta,
    weight,
    normal,
    parallel,
    rest,
    friction,
    a,
    end,
    at: (t: number) => 0.5 * a * Math.min(t, end) ** 2,
  };
}
// Exact underdamped solution with zero initial velocity. The damping field is b/(2m).
export function oscillation(p: Values, pendulum: boolean) {
  const w0 = pendulum ? Math.sqrt(p.g / p.length) : Math.sqrt(p.k / p.mass),
    b = pendulum ? 0 : p.damping,
    w = Math.sqrt(w0 * w0 - b * b),
    period = tau / w;
  const A = pendulum ? p.angle * rad : p.amplitude;
  const at = (t: number) => {
    const scale = A * Math.exp(-b * t),
      s = Math.sin(w * t),
      v = (-scale * w0 * w0 * s) / w,
      x = scale * (Math.cos(w * t) + (b * s) / w);
    return { x, v, a: -2 * b * v - w0 * w0 * x };
  };
  return { at, period, A };
}
export function wave(p: Values, standing: boolean) {
  const { length: L, frequency: f, mode: n, boundary, phase, amplitude: A } = p;
  const wavelength = standing
    ? boundary
      ? (4 * L) / (2 * n - 1)
      : (2 * L) / n
    : p.wavelength;
  const k = tau / wavelength,
    w = tau * f;
  const at = (x: number, t: number) =>
    A *
    (standing
      ? Math.sin(k * x) * Math.cos(w * t + phase * rad)
      : Math.sin(k * x - w * t + phase * rad));
  const nodes = standing
    ? Array.from(
        { length: boundary ? n : n + 1 },
        (_, i) => (i * wavelength) / 2,
      )
    : [];
  const peaks = standing
    ? Array.from({ length: n }, (_, i) => ((2 * i + 1) * wavelength) / 4)
    : [];
  return { at, nodes, peaks, wavelength, speed: f * wavelength, k, w };
}
// kPa L = J. At constant pressure temperature is independent and V follows.
export function gasState(p: Values) {
  const { process, volume, temperature, amount, pressure } = p,
    nR = amount * 8.31446261815324;
  const V = process === 1 ? (nR * temperature) / pressure : volume,
    P = process === 1 ? pressure : (nR * temperature) / volume;
  const plot =
    process === 1
      ? graph("V (L)", 900, temperature, (T) => (T * nR) / P, "T (K)", 100)
      : process === 2
        ? graph("p (kPa)", 900, temperature, (T) => (T * nR) / V, "T (K)", 100)
        : graph(
            "p (kPa)",
            50,
            volume,
            (v) => (temperature * nR) / v,
            "V (L)",
            5,
          );
  return { V, P, plot };
}
