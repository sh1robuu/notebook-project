import { lazy, Suspense, useEffect, useState } from "react";
import type { BoardEngine } from "../../modules/board/engine.ts";
import type { ParticipationSection } from "../../site/classroom/TeacherParticipation.tsx";
import { Icon } from "../Icon.tsx";
import { quizEnabled, s12Enabled } from "../../config/classroom.ts";

const ClassroomDialog = lazy(() => import("./ClassroomDialog.tsx"));
type Opening = { section: ParticipationSection; roomId?: string };

function classroomLink(): Opening | undefined {
  const query = new URLSearchParams(location.search);
  const roomId = query.get("classroom");
  const panel = query.get("panel");
  if (roomId && /^[a-f0-9-]{36}$/i.test(roomId))
    return {
      roomId,
      section:
        s12Enabled &&
        (panel === "tutor" || panel === "assessment" || panel === "data")
          ? panel
          : panel === "capture"
            ? "capture"
            : quizEnabled && panel === "quiz"
              ? "quiz"
              : quizEnabled && panel === "prediction"
                ? "prediction"
                : "gallery",
    };
}

export function BoardClassroom({ engine }: { engine: BoardEngine }) {
  const [opening, setOpening] = useState(classroomLink);
  useEffect(() => {
    if (!opening?.roomId) return;
    const url = new URL(location.href);
    if (!url.searchParams.has("classroom")) return;
    url.searchParams.delete("classroom");
    url.searchParams.delete("panel");
    history.replaceState(history.state, "", url);
  }, [opening?.roomId]);
  return (
    <>
      <button
        aria-haspopup="dialog"
        className="chrome-control"
        type="button"
        title="Bài làm của lớp"
        aria-label="Bài làm của lớp"
        onClick={() => setOpening({ section: "gallery" })}
      >
        <Icon name="image" />
      </button>
      <button
        aria-haspopup="dialog"
        className="chrome-control"
        type="button"
        title="Chụp ảnh từ điện thoại"
        aria-label="Chụp ảnh từ điện thoại"
        onClick={() => setOpening({ section: "capture" })}
      >
        <Icon name="camera" />
      </button>
      {quizEnabled && (
        <>
          <button
            type="button"
            aria-haspopup="dialog"
            className="chrome-control"
            aria-label="Kiểm tra trực tiếp"
            title="Kiểm tra trực tiếp"
            onClick={() => setOpening({ section: "quiz" })}
          >
            <Icon name="quiz" />
          </button>
          <button
            type="button"
            aria-haspopup="dialog"
            className="chrome-control"
            aria-label="Dự đoán qua điện thoại"
            title="Dự đoán qua điện thoại"
            onClick={() => setOpening({ section: "prediction" })}
          >
            <Icon name="prediction" />
          </button>
        </>
      )}
      {s12Enabled && (
        <button
          type="button"
          aria-haspopup="dialog"
          className="chrome-control"
          aria-label="Hỗ trợ học tập và đánh giá"
          title="Hỗ trợ học tập và đánh giá"
          onClick={() => setOpening({ section: "tutor" })}
        >
          <Icon name="tutor" />
        </button>
      )}
      {opening && (
        <Suspense
          fallback={
            <span className="sr-only" role="status">
              Đang mở hoạt động lớp học…
            </span>
          }
        >
          <ClassroomDialog
            engine={engine}
            section={opening.section}
            roomId={opening.roomId}
            close={() => setOpening(undefined)}
          />
        </Suspense>
      )}
    </>
  );
}
