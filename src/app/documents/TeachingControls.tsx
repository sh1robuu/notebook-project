import { useEffect, useSyncExternalStore } from "react";
import type { BoardEngine } from "../../modules/board/engine.ts";
import { getWordTeaching } from "../../modules/documents/teaching.ts";
import { orderedTeachingBlocks } from "../../modules/documents/layout.ts";
import { Icon } from "../Icon.tsx";
export function TeachingControls({ engine }: { engine: BoardEngine }) {
  const controller = getWordTeaching(engine.pages.editor);
  const state = useSyncExternalStore(
      controller.subscribe,
      controller.getSnapshot,
    ),
    model = controller.model();
  const teachingActive = Boolean(model) && state.enabled;
  useEffect(() => () => controller.dispose(), [controller]);
  useEffect(() => {
    if (!teachingActive) return;
    const enabled = () =>
      controller.getSnapshot().enabled &&
      !engine.isPointing() &&
      engine.session.state.active === "main" &&
      !engine.session.state.reading;
    const dispose = [
      engine.commands.register(
        "word-next",
        "Hiện khối tiếp theo",
        controller.next,
        ["ArrowRight", "PageDown"],
        enabled,
      ),
      engine.commands.register(
        "word-previous",
        "Hiện khối trước",
        controller.previous,
        ["ArrowLeft", "PageUp"],
        enabled,
      ),
    ];
    return () => {
      for (const stop of dispose) stop();
    };
  }, [controller, engine, teachingActive]);
  if (!model) return null;
  function edit() {
    if (
      !model ||
      engine.session.workspace.readOnly ||
      engine.session.state.presentation
    )
      return;
    engine.cancel();
    engine.pages.editor.getContainer().dispatchEvent(
      new CustomEvent("lessonboard:word-terminal", {
        detail: { document: model, blockId: state.currentBlockId },
      }),
    );
  }
  return (
    <div
      className="word-teaching-controls"
      role="group"
      aria-label="Dạy theo từng khối"
    >
      {!state.enabled ? (
        <>
          <button onClick={controller.start}>Bắt đầu dạy</button>
          {state.currentBlockId ? (
            <button onClick={controller.resume}>Tiếp tục dạy</button>
          ) : null}
        </>
      ) : (
        <>
          <button
            type="button"
            className="context-icon"
            aria-label="Hiện khối trước"
            title="Hiện khối trước"
            onClick={controller.previous}
            disabled={!state.visibleIds.length}
          >
            <Icon name="previousBuild" />
          </button>
          <button
            type="button"
            className="context-icon"
            aria-label="Hiện khối tiếp theo"
            title="Hiện khối tiếp theo"
            onClick={controller.next}
            disabled={state.visibleIds.length === state.total}
          >
            <Icon name="nextBuild" />
          </button>
          <button
            type="button"
            className="context-icon"
            aria-label="Hiện tất cả"
            title="Hiện tất cả"
            onClick={controller.revealAll}
            disabled={state.visibleIds.length === state.total}
          >
            <Icon name="reveal" />
          </button>
          <button onClick={controller.stop}>Quay lại chỉnh sửa</button>
        </>
      )}
      <span aria-label="Tiến độ giảng dạy">
        {state.enabled ? state.visibleIds.length : state.total} / {state.total}{" "}
        khối
      </span>
      <select
        aria-label="Chọn khối bài giảng"
        value={state.currentBlockId ?? ""}
        onChange={(event) => controller.selectBlock(event.target.value)}
      >
        <option value="">Chọn khối</option>
        {orderedTeachingBlocks(model)
          .filter(
            (block) => !state.enabled || state.visibleIds.includes(block.id),
          )
          .map((block, index) => (
            <option key={block.id} value={block.id}>
              {index + 1}.{" "}
              {
                {
                  paragraph: "Đoạn văn",
                  table: "Bảng",
                  image: "Ảnh",
                  unsupported: "Chưa hỗ trợ",
                }[block.kind]
              }
            </option>
          ))}
      </select>
      <button
        disabled={
          engine.session.workspace.readOnly || engine.session.state.presentation
        }
        onClick={edit}
      >
        Sửa khối đang hiện
      </button>
      {model.sections.length > 1 ? (
        <select
          aria-label="Chuyển đến mục"
          defaultValue=""
          onChange={(event) => {
            if (event.target.value != "")
              controller.jumpSection(Number(event.target.value));
          }}
        >
          <option value="">Mục</option>
          {model.sections.map((section, index) => (
            <option key={section.id} value={index}>
              Mục {index + 1} · {section.orientation}
            </option>
          ))}
        </select>
      ) : null}
      <small>
        Khi mở lại, nội dung sẽ hiện từ đầu. Bản xuất luôn có đủ các khối.
      </small>
    </div>
  );
}
