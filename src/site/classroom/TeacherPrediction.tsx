import { useCallback, useState } from "react";
import type { Room } from "../../modules/classroom/api.ts";
import { activityApi } from "../../modules/classroom/activity-api.ts";
import type {
  TeacherPredictionCommand,
  TeacherPredictionView,
} from "../../modules/classroom/prediction-types.ts";
import { useParticipation } from "./ParticipationState.ts";
import { ActivityNotice, useActivityAction } from "./ActivityState.tsx";
import { QuizContentView } from "../../app/classroom/QuizContent.tsx";
import { ActivityProjection } from "./ActivityProjection.tsx";
import { PredictionCounts } from "./PredictionCounts.tsx";
import "./quiz.css";

const labels = {
  DRAFT: "Chưa mở",
  OPEN: "Đang nhận dự đoán",
  LOCKED: "Đã khóa",
  REVEALED: "Đã công bố",
};
export default function TeacherPrediction({
  room,
  csrfToken,
  onDenied,
}: {
  room: Room;
  csrfToken: string;
  onDenied: () => void;
}) {
  const read = useCallback(
    async (signal: AbortSignal) => {
      const result = await activityApi.teacherPrediction(room.id, signal);
      return { participation: result.prediction };
    },
    [room.id],
  );
  const live = useParticipation<TeacherPredictionView>(
    read,
    room.revision,
    onDenied,
  );
  const action = useActivityAction<
    TeacherPredictionCommand,
    { prediction: TeacherPredictionView }
  >(
    `s11:teacher:${room.id}:prediction`,
    (command, key, signal) =>
      activityApi.teachPrediction(room.id, command, csrfToken, key, signal),
    (result) => live.apply({ participation: result.prediction }),
    onDenied,
  );
  const [creating, setCreating] = useState(false),
    [present, setPresent] = useState(false);
  const view = live.data?.participation,
    prediction = view?.prediction;
  if (live.unsupported)
    return <p>Dự đoán qua điện thoại chưa được bật trên máy chủ.</p>;
  if (!view)
    return (
      <div>
        <p role={live.error ? "alert" : "status"}>
          {live.error || "Đang tải dự đoán…"}
        </p>
        <button type="button" onClick={live.refresh}>
          Tải lại
        </button>
      </div>
    );
  const transition = (
    type:
      | "openPrediction"
      | "lockPrediction"
      | "revealPrediction"
      | "resetPrediction",
  ) => {
    if (prediction)
      action.act({
        type,
        predictionId: prediction.id,
        round: prediction.round,
        expectedRevision: prediction.revision,
      });
  };
  return (
    <section className="s11-activity" aria-label="Dự đoán qua điện thoại">
      <header className="participation-heading">
        <div>
          <h3>Dự đoán qua điện thoại</h3>
          <p className="classroom-muted">
            Mỗi học sinh chọn một phương án và có thể đổi trước khi giáo viên
            khóa dự đoán. Kết quả không tính vào điểm bài kiểm tra.
          </p>
        </div>
        <button type="button" onClick={() => setCreating((value) => !value)}>
          {creating ? "Đóng biểu mẫu" : "Dự đoán mới"}
        </button>
      </header>
      <ActivityNotice action={action} />
      {live.error && <p role="alert">{live.error}</p>}
      {(creating || !prediction) && (
        <form
          className="classroom-form"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const options = String(data.get("options") ?? "")
              .split("\n")
              .map((text) => text.trim())
              .filter(Boolean)
              .map((text) => ({ id: crypto.randomUUID(), text }));
            void action
              .run({
                type: "createPrediction",
                prompt: String(data.get("prompt") ?? ""),
                options,
              })
              .then(
                () => setCreating(false),
                () => {},
              );
          }}
        >
          <label>
            Câu hỏi dự đoán
            <textarea name="prompt" required maxLength={4000} />
          </label>
          <label>
            Các lựa chọn (mỗi dòng một lựa chọn)
            <textarea
              name="options"
              required
              placeholder={"Tăng\nGiảm\nKhông đổi"}
              rows={4}
              maxLength={3000}
            />
          </label>
          <button disabled={action.busy} type="submit">
            Lưu dự đoán
          </button>
        </form>
      )}
      {prediction && (
        <>
          <div className="participation-heading">
            <h3>{prediction.prompt}</h3>
            <span role="status">
              Vòng {prediction.round} · {labels[prediction.state]}
            </span>
          </div>
          <div className="classroom-actions">
            {prediction.state === "DRAFT" && (
              <button
                disabled={action.busy}
                onClick={() => transition("openPrediction")}
              >
                Mở dự đoán
              </button>
            )}
            {prediction.state === "OPEN" && (
              <button
                disabled={action.busy}
                onClick={() => transition("lockPrediction")}
              >
                Khóa dự đoán
              </button>
            )}
            {prediction.state === "LOCKED" && (
              <button
                disabled={action.busy}
                onClick={() => transition("revealPrediction")}
              >
                Công bố dự đoán
              </button>
            )}
            {["LOCKED", "REVEALED"].includes(prediction.state) && (
              <button
                disabled={action.busy}
                onClick={() => transition("resetPrediction")}
              >
                Tạo vòng mới
              </button>
            )}
            <a href="#classroom-invitation">Mã QR vào lớp</a>
            <button type="button" onClick={() => setPresent(true)}>
              Trình chiếu dự đoán
            </button>
          </div>
          <PredictionCounts prediction={prediction} tally={view.tally} />
          <p className="classroom-muted">
            {view.responseCount} phiên đã chọn. Đây là số phiên tham gia, không
            xác nhận số người riêng biệt.
          </p>
          <form
            className="classroom-form"
            key={prediction.id + ":" + prediction.round}
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              action.act({
                type: "manualTally",
                predictionId: prediction.id,
                round: prediction.round,
                expectedRevision: prediction.revision,
                counts: prediction.options.map((option) => ({
                  optionId: option.id,
                  count: Number(data.get(option.id) ?? 0),
                })),
              });
            }}
          >
            <fieldset disabled={action.busy || prediction.state === "REVEALED"}>
              <legend>Phiếu đếm trực tiếp tại lớp</legend>
              <div className="prediction-manual">
                {prediction.options.map((option) => (
                  <label key={option.id}>
                    {option.text}
                    <input
                      name={option.id}
                      type="number"
                      min="0"
                      max="10000"
                      step="1"
                      defaultValue={
                        view.tally.find((item) => item.optionId === option.id)
                          ?.manual ?? 0
                      }
                    />
                  </label>
                ))}
              </div>
              <button type="submit">Lưu số đếm trực tiếp</button>
            </fieldset>
            {prediction.state === "REVEALED" && (
              <p className="classroom-muted">
                Số đếm đã công bố được giữ cho vòng này. Tạo vòng mới để nhập
                lại.
              </p>
            )}
          </form>
          <form
            className="classroom-form"
            key={prediction.id + ":observation:" + prediction.round}
            onSubmit={(event) => {
              event.preventDefault();
              const data = new FormData(event.currentTarget);
              action.act({
                type: "recordObservation",
                predictionId: prediction.id,
                round: prediction.round,
                expectedRevision: prediction.revision,
                observation: String(data.get("observation") ?? ""),
              });
            }}
          >
            <label>
              Quan sát sau thí nghiệm
              <textarea
                name="observation"
                defaultValue={prediction.observation}
                maxLength={4000}
              />
            </label>
            <button disabled={action.busy} type="submit">
              Lưu quan sát
            </button>
          </form>
          {present && (
            <ActivityProjection
              label="Trình chiếu dự đoán"
              close={() => setPresent(false)}
            >
              <QuizContentView content={{ text: prediction.prompt }} />
              {prediction.state === "REVEALED" ? (
                <PredictionCounts prediction={prediction} tally={view.tally} />
              ) : (
                <ol>
                  {prediction.options.map((option) => (
                    <li key={option.id}>{option.text}</li>
                  ))}
                </ol>
              )}
              {prediction.state === "REVEALED" && prediction.observation && (
                <p>{prediction.observation}</p>
              )}
            </ActivityProjection>
          )}
        </>
      )}
    </section>
  );
}
