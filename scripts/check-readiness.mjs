import { setTimeout as sleep } from "node:timers/promises";
// Two public read-only probes, sequentially. Never follow redirects or send credentials.
export async function readiness(host, request = fetch, wait = sleep) {
  const history = [];
  for (let i = 0; i < 3; i++) {
    let response;
    try {
      response = await request("https://" + host + "/api/classroom/ready", {
        redirect: "manual",
        signal: AbortSignal.timeout(65000),
      });
    } catch {
      history.push("network failure");
      break;
    }
    const json =
      response.headers.get("content-type")?.split(";")[0] ===
      "application/json";
    const code = response.status;
    history.push(code + " " + (json ? "JSON" : "non-JSON"));
    if (code === 200 && json) {
      const data = await response.json().catch(() => null);
      return { host, history, ready: data?.status === "ready" };
    }
    await response.body?.cancel();
    if (i === 2 || ![429, 502, 503, 504].includes(code)) break;
    const raw = response.headers.get("retry-after");
    const delay =
      raw && /^\d+$/.test(raw)
        ? Number(raw) * 1000
        : Date.parse(raw ?? "") - Date.now();
    if (delay > 60000) {
      history.push("defer retry");
      break;
    }
    await wait(
      Math.max(5000 * 2 ** i, delay || 0) + Math.floor(Math.random() * 750),
    );
  }
  return { host, history, ready: false };
}
if (import.meta.main)
  for (const host of [
    "noteboardbymaikhuyen.vercel.app",
    "noteboard-29bo.onrender.com",
  ]) {
    const result = await readiness(host);
    console.log(JSON.stringify(result));
    if (!result.ready) process.exitCode = 1;
  }
