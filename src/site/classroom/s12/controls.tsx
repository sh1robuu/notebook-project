import { useCallback } from "react";
import { classroomApiPrefix, classroomRequest, roomPath } from "../../../modules/classroom/api.ts";
import { ActivityNotice, useActivityAction } from "../ActivityState.tsx";
import { useParticipation } from "../ParticipationState.ts";
import "./study.css";

type Read<T> = { view: T; csrfToken?: string };
type View = { revision: number; serverTime?: string };
export type StudyCommand<C> = (command: C) => Promise<void>;

export function useStudy<T extends View, C extends object>({
  path, key, revision, csrfToken, onDenied, unwrap,
}: {
  path: string; key: string; revision: number; csrfToken?: string;
  onDenied: () => void; unwrap: (result: unknown) => Read<T>;
}) {
  const read = useCallback(async (signal: AbortSignal) => {
    const result = unwrap(await classroomRequest(path, { signal }));
    return { participation: { ...result.view, serverTime: result.view.serverTime ?? new Date().toISOString() }, csrfToken: result.csrfToken };
  }, [path, unwrap]);
  const live = useParticipation(read, revision, onDenied);
  const apply = (raw: unknown) => {
    const result = unwrap(raw);
    live.apply({ participation: { ...result.view, serverTime: result.view.serverTime ?? new Date().toISOString() }, ...(result.csrfToken ? { csrfToken: result.csrfToken } : {}) });
  };
  const token = csrfToken ?? live.data?.csrfToken;
  const submit = (body: C, key: string, signal: AbortSignal) => classroomRequest(
    `${path}/commands`, { body, key, signal, csrfToken: token }, AbortSignal.timeout(45_000),
  );
  const action = useActivityAction<C, unknown>(key, submit, apply, onDenied);
  const separate = useActivityAction<C, unknown>(key + ":separate", submit, apply, onDenied);
  return { ...live, view: live.data?.participation, action, separate, csrfToken: token };
}

export const teacherPath = (roomId: string, panel: string) => `${roomPath(roomId)}/${panel}`;
export const downloadGradesPath = (roomId: string) => classroomApiPrefix + teacherPath(roomId, "assessment/export");

export function StudyNotice({ state }: { state: { unsupported: boolean; error: string; refresh: () => void; view?: unknown; action: Parameters<typeof ActivityNotice>[0]["action"] } }) {
  return <>
    {state.unsupported && <p>Máy chủ chưa mở mục này.</p>}
    {!state.view && !state.error && !state.unsupported && <p role="status">Đang tải…</p>}
    {state.error && <p role="alert">{state.error} <button type="button" onClick={state.refresh}>Tải lại</button></p>}
    {state.view && <ActivityNotice action={state.action} />}
  </>;
}

export function epochDate(value: string) {
  return new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}
