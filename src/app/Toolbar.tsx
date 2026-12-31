import { devicePreferences } from "../modules/workspace/preferences.ts";
import { objectLabel } from "./objectLabel.ts";
import { useRef, useState, useSyncExternalStore } from "react";
import type { CSSProperties, ComponentProps } from "react";
import type { BoardEngine } from "../modules/board/engine.ts";
import { Icon } from "./Icon.tsx";
import { CallerTools } from "./classroom/CallerTools.tsx";
import { ObjectProperties } from "./ObjectProperties.tsx";
import { ScienceTools } from "./science/ScienceTools.tsx";
import { MathTools } from "./math/MathTools.tsx";
import { InteractiveTools } from "./interactive/InteractiveTools.tsx";
import { AdaptiveTools } from "./ToolDisclosures.tsx";
import { ScratchpadControls } from "./ScratchpadPane.tsx";

const drawingTools = [
  ["select", "select", "Chọn", "V"],
  ["draw", "pen", "Bút viết", "P"],
  ["highlight", "highlight", "Bút đánh dấu", "Shift+P"],
  ["eraser", "erase", "Tẩy cả nét", "E"],
  ["partial_eraser", "partial", "Tẩy một phần", "Shift+E"],
  ["hand", "hand", "Di chuyển bảng", "H"],
] as const;
const shortLabel = {
  select: "Chọn",
  draw: "Bút viết",
  highlight: "Đánh dấu",
  eraser: "Tẩy nét",
  partial_eraser: "Tẩy vùng",
  hand: "Di chuyển",
};
const primaryColors = [
  ["black", "Mực đen", "#182127"],
  ["blue", "Mực xanh dương", "#2463b5"],
  ["red", "Mực đỏ", "#c13d45"],
  ["green", "Mực xanh lá", "#27825b"],
  ["orange", "Mực cam", "#c07422"],
  ["yellow", "Mực vàng", "#e4bd2a"],
] as const;
const extraColors = [
  ["violet", "Mực tím", "#7945be"],
  ["light-violet", "Mực tím nhạt", "#b886e9"],
  ["light-blue", "Mực xanh dương nhạt", "#4b9fe9"],
  ["light-green", "Mực xanh lá nhạt", "#5cb973"],
  ["light-red", "Mực đỏ nhạt", "#e58188"],
  ["grey", "Mực xám", "#73777f"],
  ["white", "Mực trắng", "#ffffff"],
] as const;
const widths = [
  ["s", "Nét mảnh", 3],
  ["m", "Nét vừa", 7],
  ["l", "Nét đậm", 11],
  ["xl", "Nét rất đậm", 15],
] as const;
const shapes = [
  "rectangle",
  "ellipse",
  "triangle",
  "pentagon",
  "hexagon",
] as const;
type InkColor = (typeof primaryColors)[number] | (typeof extraColors)[number];
type IconName = ComponentProps<typeof Icon>["name"];

export function Toolbar({ engine }: { engine: BoardEngine }) {
  const { favorites } = useSyncExternalStore(
    devicePreferences.subscribe,
    devicePreferences.getSnapshot,
  ).value;
  const rank = (id: string) =>
    favorites.includes(id) ? favorites.indexOf(id) : 4;
  const tool = useSyncExternalStore(
    engine.subscribe,
    () => engine.getSnapshot().tool,
  );
  const readOnly = useSyncExternalStore(
    engine.subscribe,
    () => engine.getSnapshot().readOnly,
  );
  const editing = engine.editing;
  const math = useSyncExternalStore(
    editing.subscribe,
    () => editing.getSnapshot().mathPanel,
  );
  const busy = useSyncExternalStore(
    editing.subscribe,
    () => editing.getSnapshot().busy,
  );
  const file = useRef<HTMLInputElement>(null);
  return (
    <aside className="drawing-bar" aria-label="Thanh công cụ vẽ">
      <div
        className="draw-group pen-group"
        role="group"
        aria-label="Công cụ vẽ"
      >
        {[...drawingTools]
          .sort((a, b) => rank(a[0]) - rank(b[0]))
          .map(([id, icon, label, key]) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={label + " (" + key + ")"}
              aria-keyshortcuts={key}
              aria-pressed={tool === id}
              disabled={readOnly && id !== "hand" && id !== "select"}
              onClick={() => engine.setTool(id)}
            >
              <Icon name={icon} />
              <span className="dock-caption">{shortLabel[id]}</span>
            </button>
          ))}
      </div>
      <AdaptiveTools
        label="Bút và công cụ giảng dạy"
        className="drawing-extra"
        leading={<InkControls engine={engine} readOnly={readOnly} />}
      >
        <div
          className="draw-group teaching-tools insert-tools"
          role="group"
          aria-label="Công cụ chèn và giảng dạy"
        >
          <Shapes engine={engine} tool={tool} readOnly={readOnly} />
          <ToolButton
            label="Văn bản"
            tooltip="Văn bản (T)"
            icon="text"
            pressed={tool === "text"}
            disabled={readOnly}
            action={() => engine.setTool("text")}
          />
          <ToolButton
            label="Công thức"
            icon="equation"
            disabled={readOnly}
            action={() => editing.newEquation()}
          />
          <ToolButton
            label="Chèn ảnh"
            icon="image"
            disabled={readOnly || busy}
            action={() => file.current?.click()}
          />
        </div>
        <div
          className="draw-group teaching-tools subject-tools"
          role="group"
          aria-label="Toán học và mô phỏng"
        >
          <MathTools engine={engine} request={math} readOnly={readOnly} />
          <ScienceTools
            key={"science" + engine.surface + engine.editorEpoch}
            engine={engine}
            readOnly={readOnly}
          />
          <InteractiveTools
            key={engine.surface + ":" + engine.editorEpoch}
            engine={engine}
            canInsert={!readOnly}
          />
          <CallerTools engine={engine} />
        </div>
        <DrawingSettings engine={engine} />
      </AdaptiveTools>
      <div className="draw-group scratch-command">
        <ScratchpadControls session={engine.session} section="toggle" />
      </div>
      <SelectionInspector engine={engine} />
      <input
        hidden
        ref={file}
        type="file"
        multiple
        accept="image/png,image/jpeg"
        aria-label="Ảnh trên thiết bị"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          void editing.importImages(files);
        }}
      />
    </aside>
  );
}

function ToolButton({
  icon,
  label,
  tooltip = label,
  pressed,
  disabled,
  action,
}: {
  icon: IconName;
  label: string;
  tooltip?: string;
  pressed?: boolean;
  disabled?: boolean;
  action: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={tooltip}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={action}
    >
      <Icon name={icon} />
      <span className="dock-caption">{label}</span>
    </button>
  );
}
const shapeIcon = {
  rectangle: "M3 5h18v14H3Z",
  ellipse: "M3 12a9 7 0 1 0 18 0 9 7 0 1 0-18 0",
  triangle: "M12 3 22 20H2Z",
  pentagon: "M12 2 22 10 18 21H6L2 10Z",
  hexagon: "M7 3H17L22 12 17 21H7L2 12Z",
};
function Shapes({
  engine,
  tool,
  readOnly,
}: {
  engine: BoardEngine;
  tool: ReturnType<BoardEngine["getSnapshot"]>["tool"];
  readOnly: boolean;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  function finishChoice() {
    const menu = disclosure.current;
    if (!menu) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }
  return (
    <details
      className="tool-disclosure shapes-disclosure"
      data-tool-disclosure
      ref={disclosure}
    >
      <summary
        role="button"
        aria-label="Hình vẽ"
        className="chrome-control"
        title="Hình vẽ (R)"
        aria-keyshortcuts="R"
        aria-pressed={["geo", "line", "arrow"].includes(tool)}
        onClick={() => {
          if (
            !disclosure.current?.open &&
            !readOnly &&
            !["geo", "line", "arrow"].includes(tool)
          )
            engine.setTool("geo");
        }}
      >
        <Icon name="shapes" />
        <span className="dock-caption">Hình vẽ</span>
        <Icon name="chevron" />
      </summary>
      <div
        className="tool-flyout shape-choices"
        role="group"
        aria-label="Hình cơ bản"
      >
        {shapes.map((shape) => (
          <button
            key={shape}
            type="button"
            disabled={readOnly}
            onClick={() => {
              engine.editing.geo(shape);
              finishChoice();
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            >
              <path d={shapeIcon[shape]} />
            </svg>
            {objectLabel(shape)}
          </button>
        ))}
        {(["line", "arrow"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            disabled={readOnly}
            onClick={() => {
              engine.setTool(kind);
              finishChoice();
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              aria-hidden="true"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
            >
              <path
                d={kind === "arrow" ? "M4 20 20 4M8 4h12v12" : "M4 20 20 4"}
              />
            </svg>
            {objectLabel(kind)}
          </button>
        ))}
      </div>
    </details>
  );
}
function InkControls({
  engine,
  readOnly,
}: {
  engine: BoardEngine;
  readOnly: boolean;
}) {
  const activeColor = useSyncExternalStore(
    engine.subscribe,
    () => engine.getSnapshot().color,
  );
  const activeSize = useSyncExternalStore(
    engine.subscribe,
    () => engine.getSnapshot().size,
  );
  const extra = useRef<HTMLDetailsElement>(null);
  const selection = extraColors.find(([color]) => color === activeColor);
  const colorButton = ([color, label, hex]: InkColor, more = false) => (
    <button
      key={color}
      type="button"
      className="ink-swatch"
      aria-label={label}
      title={label}
      aria-pressed={activeColor === color}
      style={{ "--swatch": hex } as CSSProperties}
      onClick={() => {
        engine.setColor(color);
        if (more && extra.current) {
          extra.current.open = false;
          extra.current.querySelector("summary")?.focus();
        }
      }}
    >
      <span aria-hidden="true" />
    </button>
  );
  return (
    <div className="draw-group ink-controls">
      <span className="ink-label" aria-hidden="true">
        Màu mực
      </span>
      <fieldset className="ink-palette" disabled={readOnly}>
        <legend className="sr-only">Màu mực</legend>
        {primaryColors.map((color) => colorButton(color))}
        <details
          className="tool-disclosure extra-ink"
          data-tool-disclosure
          ref={extra}
        >
          <summary
            className="chrome-control"
            title="Thêm màu mực"
            aria-label="Thêm màu mực"
            style={{ "--swatch": selection?.[2] } as CSSProperties}
          >
            <span
              className={selection ? "current-swatch" : "color-wheel"}
              aria-hidden="true"
            />
            <Icon name="chevron" />
          </summary>
          <div className="tool-flyout extra-swatches">
            {extraColors.map((color) => colorButton(color, true))}
          </div>
        </details>
      </fieldset>
      <span className="ink-label" aria-hidden="true">
        Cỡ nét
      </span>
      <fieldset className="ink-sizes" disabled={readOnly}>
        <legend className="sr-only">Độ dày nét</legend>
        {widths.map(([size, label, diameter]) => (
          <button
            key={size}
            type="button"
            aria-label={label}
            title={label}
            aria-pressed={activeSize === size}
            onClick={() => engine.setSize(size)}
          >
            <span
              aria-hidden="true"
              style={{ blockSize: Math.ceil(diameter / 2) }}
            />
          </button>
        ))}
      </fieldset>
    </div>
  );
}
function DrawingSettings({ engine }: { engine: BoardEngine }) {
  const snap = useSyncExternalStore(
    engine.editing.subscribe,
    () => engine.editing.getSnapshot().snap,
  );
  const touchMode = useSyncExternalStore(
    engine.subscribe,
    () => engine.getSnapshot().touchMode,
  );
  return (
    <details className="tool-disclosure drawing-settings" data-tool-disclosure>
      <summary
        className="chrome-control"
        role="button"
        aria-label="Cài đặt vẽ"
        title="Cài đặt vẽ"
      >
        <Icon name="settings" />
        <span className="settings-label">Cài đặt vẽ</span>
      </summary>
      <div className="tool-flyout">
        <label className="snap-control">
          <input
            type="checkbox"
            className="editor-switch"
            checked={snap}
            onChange={(event) => engine.editing.setSnap(event.target.checked)}
          />{" "}
          Tự động căn chỉnh
        </label>
        <label className="touch-setting">
          Thao tác chạm
          <select
            value={touchMode}
            onChange={(event) =>
              engine.setTouchMode(
                event.target.value === "write" ? "write" : "pan",
              )
            }
          >
            <option value="pan">Chạm để di chuyển</option>
            <option value="write">Chạm để viết</option>
          </select>
        </label>
      </div>
    </details>
  );
}
function SelectionInspector({ engine }: { engine: BoardEngine }) {
  const editing = engine.editing;
  const selection = useSyncExternalStore(
    editing.subscribe,
    () => editing.getSnapshot().selected.length,
  );
  const textEditing = useSyncExternalStore(
    editing.subscribe,
    () => editing.getSnapshot().isTextEditing,
  );
  const message = useSyncExternalStore(
    editing.subscribe,
    () => editing.getSnapshot().message,
  );
  const [closed, setClosed] = useState(false);
  const show = selection > 0 || textEditing;
  return (
    <>
      {show && closed ? (
        <ToolButton
          label="Hiện thuộc tính đối tượng"
          icon="settings"
          action={() => setClosed(false)}
        />
      ) : null}
      {show && !closed ? (
        <div className="selection-inspector">
          <button
            type="button"
            className="inspector-close"
            aria-label="Ẩn thuộc tính đối tượng"
            title="Ẩn thuộc tính đối tượng"
            onClick={() => setClosed(true)}
          >
            <Icon name="close" />
          </button>
          <ObjectProperties engine={engine} />
        </div>
      ) : null}
      {message ? (
        <p role="status" className="file-message editing-message">
          {message}
        </p>
      ) : null}
    </>
  );
}
