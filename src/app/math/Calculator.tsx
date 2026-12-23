import { useEffect, useId, useRef, useState } from "react";
import type {
  AngleMode,
  Calculation,
  MathResult,
} from "../../modules/math/types.ts";
import type { MathWorkerClient } from "../../modules/math/worker-client.ts";

import { Icon } from "../Icon.tsx";
import {
  formatResult,
  functions,
  numbers,
  type Key,
} from "./calculatorKeys.ts";
import "./calculator.css";

const modeKey = "lessonboard.math.angle";
type Layer = "shift" | "alpha" | "store" | "recall";
type Panel = "menu" | "options" | "history" | "variable" | "integral";
let recentCalculations: Calculation[] = [];

export function Calculator({
  worker,
  readOnly,
  onInsert,
  onClose,
}: {
  worker: MathWorkerClient;
  readOnly: boolean;
  onClose: () => void;
  onInsert: (text: string) => boolean;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<AbortController | undefined>(undefined);
  const [source, setSource] = useState("");
  const [mode, setMode] = useState<AngleMode>(() => {
    try {
      return localStorage.getItem(modeKey) === "DEG" ? "DEG" : "RAD";
    } catch {
      return "RAD";
    }
  });
  const [history, setHistory] = useState(recentCalculations);
  const [result, setResult] = useState<MathResult<Calculation>>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const value = result?.status === "supported" ? result.value : undefined;
  useEffect(() => () => pending.current?.abort(), []);

  function resetResult() {
    pending.current?.abort();
    pending.current = undefined;
    setResult(undefined);
    setFormat("decimal");
    setIndex(-1);
    setBusy(false);
    setNotice("");
  }
  function changeMode(next: AngleMode) {
    resetResult();
    setMode(next);
    try {
      localStorage.setItem(modeKey, next);
    } catch {
      /* Can still calculate in this session. */
    }
  }
  const [layer, setLayer] = useState<Layer | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [index, setIndex] = useState(-1);
  const [memory, setMemory] = useState<Record<string, number>>({});
  const [format, setFormat] =
    useState<Parameters<typeof formatResult>[1]>("decimal");
  const [x, setX] = useState("");
  const [bounds, setBounds] = useState(["0", "1"]);
  const display = value ? formatResult(value.value, format, value.display) : "";
  const focusAt = (at: number) => {
    const field = input.current;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (!touch) field?.focus({ preventScroll: true });
    requestAnimationFrame(() => {
      if (touch || document.activeElement === field)
        field?.setSelectionRange(at, at);
    });
  };
  function update(next: string, at = next.length) {
    if (next.length > 1024) {
      setNotice("Biểu thức quá dài.");
      return;
    }
    resetResult();
    setSource(next);
    focusAt(at);
  }
  function write(text: string, backspace = false, offset = 0) {
    const field = input.current;
    const selection = field?.selectionStart ?? source.length;
    const end = field?.selectionEnd ?? selection;
    const start =
      backspace && selection === end ? Math.max(0, selection - 1) : selection;
    if (
      (text === "−" || text === "+") &&
      /\de$/i.test(source) &&
      start === source.length
    )
      text = text === "−" ? "-" : "+";
    if (value && !backspace && start === end && end === source.length) {
      const prefix = /^[+−×÷^!%]/.test(text) ? "(" + value.value + ")" : "";
      update(prefix + text, prefix.length + text.length + offset);
      return;
    }
    update(
      source.slice(0, start) + text + source.slice(end),
      start + text.length + offset,
    );
  }
  async function calculate(text = source) {
    const sourceText = text.trim();
    if (!sourceText || busy) return;
    const missing = [...sourceText].reduce(
      (n, c) => n + Number(c === "(") - Number(c === ")"),
      0,
    );
    const expression = sourceText + ")".repeat(Math.max(0, missing));
    if (expression.length > 1024) {
      setNotice("Biểu thức quá dài.");
      return;
    }
    setSource(expression);
    setIndex(-1);
    setPanel(null);
    setFormat("decimal");
    focusAt(expression.length);
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setNotice("");
    try {
      const calculated = await worker.run(
        { kind: "calculator", source: expression, mode },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResult(calculated);
      if (calculated.status === "supported") {
        recentCalculations = [
          calculated.value,
          ...recentCalculations.filter(
            (item) => item.expression !== expression || item.mode !== mode,
          ),
        ].slice(0, 12);
        setHistory(recentCalculations);
        setIndex(0);
      }
    } catch {
      if (!controller.signal.aborted)
        setNotice("Không tính được. Hãy thử lại.");
    } finally {
      if (pending.current === controller) {
        pending.current = undefined;
        setBusy(false);
      }
    }
  }
  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(display);
      setNotice("Đã sao chép kết quả.");
    } catch {
      setNotice(
        "Không truy cập được bộ nhớ tạm. Hãy chọn và sao chép kết quả.",
      );
    }
  }

  function recall(i: number) {
    const item = history[i];
    if (!item) {
      if (i < 0 && index === 0) update("");
      return;
    }
    changeMode(item.mode);
    setPanel(null);
    setIndex(i);
    setSource(item.expression);
    setResult({ status: "supported", value: item, warnings: [] });
    focusAt(item.expression.length);
  }
  function save(name: string, number: number) {
    if (!Number.isFinite(number)) {
      setNotice("Số quá lớn để lưu.");
      return;
    }
    setMemory({ ...memory, [name]: number });
    setNotice(
      "Đã lưu " + Number(number.toPrecision(12)) + " vào " + name + ".",
    );
  }
  function toggle(which: Panel) {
    setPanel(panel === which ? null : which);
    setLayer(null);
    setNotice("");
  }
  function key(action: string) {
    setLayer(null);
    setNotice("");
    const ans = history[0]?.value ?? 0;
    const current =
      value?.value ??
      (source.trim()
        ? Number(source.replace(",", ".").replace("−", "-"))
        : ans);
    switch (action) {
      case "menu":
      case "options":
      case "history":
        toggle(action);
        return;
      case "close":
        onClose();
        return;
      case "clear":
        setPanel(null);
        update("");
        return;
      case "delete":
        write("", true);
        return;
      case "calculate":
        if (!source.trim()) {
          setNotice("Nhập biểu thức có x, rồi nhấn CALC.");
          return;
        }
        if (/\bx\b|\dx\b/i.test(source) && !source.startsWith("∫(")) {
          toggle("variable");
          return;
        }
        void calculate();
        return;
      case "equals":
        if (!source.trim()) {
          setNotice("Nhập biểu thức cần tính.");
          return;
        }
        void calculate();
        return;
      case "integral":
        setSource(source || "x");
        resetResult();
        toggle("integral");
        return;
      case "dms":
      case "eng":
      case "format": {
        const next = action === "format" ? "fraction" : action;
        if (!value) {
          if (!source.trim()) {
            setNotice("Nhập số cần chuyển đổi.");
            return;
          }
          void calculate();
        }
        setFormat(format === next ? "decimal" : next);
        return;
      }
      case "store":
      case "recall":
        if (layer !== action) setLayer(action);
        return;
      case "add":
      case "subtract":
        if (Number.isFinite(current))
          save("M", (memory.M ?? 0) + (action === "add" ? 1 : -1) * current);
        else setNotice("Nhấn = trước khi lưu vào bộ nhớ.");
        return;
      case "negative":
        write("−");
        return;
      case "answer":
      case "answerSquare":
        write("(" + ans + ")" + (action === "answerSquare" ? "^2" : ""));
        return;
      case "fraction":
        if (!source.trim()) update("()/()", 1);
        else write("÷");
        return;
      case "cubeRoot":
        write("root(;3)", false, -3);
        return;
      case "inverse":
        if (!source.trim()) write("1/(");
        else update("1/(" + source + ")");
        return;
      case "euler":
        write("(e)");
        return;
      case "e":
        write(source.trim() ? "e" : "1e");
        return;
    }
    if (/^[A-FM]$/.test(action)) {
      if (layer === "store") {
        if (Number.isFinite(current)) save(action, current);
        else setNotice("Nhấn = trước khi lưu vào bộ nhớ.");
      } else write("(" + (memory[action] ?? 0) + ")");
      return;
    }
    write(action);
  }
  function renderKey(item: Key) {
    const alt = layer === "shift" ? item.shift : layer ? item.alpha : undefined;
    const [label, action, name] = alt ?? [item.label, item.action, item.name];
    const title = name ?? label;
    const memoryKey = /^[A-FM]$/.test(action);
    return (
      <button
        key={item.label}
        type="button"
        data-action={item.action}
        className="calc-key"
        aria-label={memoryKey && layer === "store" ? "Lưu vào " + label : title}
        title={title}
        onClick={() => key(action)}
      >
        <span className="calc-legends" aria-hidden="true">
          <span>{item.shift?.[0]}</span>
          <b>{item.alpha?.[0]}</b>
        </span>
        <span
          className="calc-cap"
          data-layer={alt ? layer : undefined}
          aria-hidden="true"
        >
          {action === "fraction" ? (
            <svg
              width="16"
              height="21"
              viewBox="0 0 16 21"
              stroke="currentColor"
              strokeWidth="1.4"
              fill="none"
            >
              <path d="M4 2h8v6H4zM1 10.5h14M4 13h8v6H4z" />
            </svg>
          ) : (
            label
          )}
        </span>
      </button>
    );
  }
  function submit() {
    if (panel === "variable") {
      if (!x.trim() || !Number.isFinite(Number(x.replace(",", ".")))) {
        setNotice("Hãy nhập một số cho x.");
        return;
      }
      void calculate(
        source.replace(
          /(^|[^a-z])x(?![a-z])/gi,
          (_, p: string) => p + "(" + x + ")",
        ),
      );
    } else if (panel === "integral") {
      if (!source.trim() || bounds.some((b) => !b.trim())) {
        setNotice("Nhập hàm số và cả hai cận.");
        return;
      }
      void calculate("∫(" + source + ";" + bounds.join(";") + ")");
    } else key("calculate");
  }
  const arrows = [
    ["left", "Sang trái"],
    ["up", "Phép tính trước"],
    ["down", "Phép tính sau"],
    ["right", "Sang phải"],
  ];
  const help =
    layer === "store"
      ? "Chọn A đến F hoặc M để lưu."
      : layer === "recall"
        ? "Chọn ô nhớ cần dùng."
        : layer === "shift"
          ? "Chọn chức năng màu vàng."
          : layer === "alpha"
            ? "Chọn ký hiệu màu đỏ."
            : "";
  const panelTitles = {
    history: "Lịch sử tính",
    options: "Tùy chọn",
    menu: "Trình đơn",
    variable: "Tính tại một điểm",
    integral: "Tích phân xác định",
  };
  return (
    <form
      className="math-panel-body calc-form"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && (panel || layer)) {
          event.preventDefault();
          setPanel(null);
          setLayer(null);
          input.current?.focus();
        }
      }}
    >
      <section className="calc-case" aria-label="Máy tính cầm tay">
        <div className="calc-face">
          <div className="calc-brand">
            <strong>NOTEBOARD</strong>
            <span>
              fx-580<span>VN X</span>
            </span>
          </div>
          <div className="calc-display">
            <div className="calc-status">
              <span>
                {layer === "shift"
                  ? "S"
                  : layer === "alpha"
                    ? "A"
                    : layer === "store"
                      ? "STO"
                      : layer === "recall"
                        ? "RCL"
                        : ""}
              </span>
              <b>{memory.M ? "M" : ""}</b>
              <span>
                {history.length ? "▲" : ""}
                {index >= 0 ? "▼" : ""}
              </span>
              <div role="group" aria-label="Đơn vị góc">
                {(["DEG", "RAD"] as const).map((angle) => (
                  <button
                    key={angle}
                    type="button"
                    aria-pressed={mode === angle}
                    onClick={() => {
                      changeMode(angle);
                      if (!window.matchMedia("(pointer: coarse)").matches)
                        input.current?.focus({ preventScroll: true });
                    }}
                  >
                    {angle}
                  </button>
                ))}
              </div>
            </div>
            <input
              ref={input}
              id={id}
              aria-label="Biểu thức cần tính"
              className="math-input"
              value={source}
              placeholder="0"
              inputMode="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={1024}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault();
                  recall(
                    e.key === "ArrowUp"
                      ? Math.min(index + 1, history.length - 1)
                      : index - 1,
                  );
                } else if (e.key === "=" || e.key === "Enter") {
                  e.preventDefault();
                  submit();
                }
              }}
              onChange={(event) => {
                resetResult();
                setSource(event.target.value);
              }}
            />
            {result && result.status !== "supported" ? (
              <p className="calc-error" role="alert">
                {result.message}
              </p>
            ) : (
              <output
                htmlFor={id}
                data-testid="calculator-result"
                aria-label="Kết quả"
                className={display.length > 15 ? "is-long" : ""}
              >
                {busy ? "…" : display || "0"}
              </output>
            )}
          </div>
        </div>
        <div
          inert={!!panel}
          className="calc-controls"
          role="group"
          aria-label="Bàn phím khoa học"
          onMouseDown={(event) => event.preventDefault()}
        >
          <div className="calc-scientific">
            {(["shift", "alpha"] as const).map((l) => (
              <button
                type="button"
                className={"calc-top " + l}
                key={l}
                aria-pressed={layer === l}
                onClick={() => {
                  setLayer(layer === l ? null : l);
                  setNotice("");
                }}
              >
                {l.toUpperCase()}
              </button>
            ))}
            <div className="calc-pad">
              {arrows.map(([dir, label]) => (
                <button
                  key={dir}
                  type="button"
                  className={dir}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    if (dir === "up" || dir === "down")
                      recall(
                        dir === "up"
                          ? Math.min(index + 1, history.length - 1)
                          : index - 1,
                      );
                    else
                      focusAt(
                        Math.max(
                          0,
                          Math.min(
                            source.length,
                            (input.current?.selectionStart ?? source.length) +
                              (dir === "left" ? -1 : 1),
                          ),
                        ),
                      );
                  }}
                >
                  <svg
                    viewBox="0 0 16 12"
                    width="14"
                    height="11"
                    aria-hidden="true"
                  >
                    <path d="m1 10 7-8 7 8Z" fill="currentColor" />
                  </svg>
                </button>
              ))}
            </div>
            <button
              className="calc-top"
              type="button"
              aria-label="Trình đơn"
              aria-expanded={panel === "menu"}
              onClick={() => toggle("menu")}
            >
              MENU
            </button>
            <button
              className="calc-top"
              type="button"
              title="Bật và xóa biểu thức"
              onClick={() => key("clear")}
            >
              ON
            </button>
            {functions.map(renderKey)}
          </div>
          <div className="calc-numbers">{numbers.map(renderKey)}</div>
        </div>
        {panel ? (
          <section className="calc-sheet" aria-label={panelTitles[panel]}>
            <div className="calc-sheet-title">
              <strong>{panelTitles[panel]}</strong>
              <button
                autoFocus={panel !== "variable" && panel !== "integral"}
                type="button"
                aria-label="Quay lại bàn phím"
                onClick={() => {
                  setPanel(null);
                  input.current?.focus();
                }}
              >
                <Icon name="close" />
              </button>
            </div>
            {panel === "menu" ? (
              <>
                <button type="button" onClick={() => toggle("history")}>
                  Lịch sử tính
                </button>
                <button type="button" onClick={() => toggle("options")}>
                  Tùy chọn và cách dùng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMemory({});
                    setNotice("Đã xóa các ô nhớ.");
                    setPanel(null);
                  }}
                >
                  Xóa bộ nhớ A–F và M
                </button>
              </>
            ) : null}
            {panel === "options" ? (
              <>
                <p>
                  Nhấn SHIFT để dùng chữ vàng, ALPHA để gọi biến màu đỏ. Nhấn
                  STO rồi chọn ô nhớ để lưu một số hoặc kết quả.
                </p>
                <p>
                  Dùng ▲ và ▼ để xem lại phép tính. Nhấn ◀ và ▶ để di chuyển con
                  trỏ.
                </p>
                <p>
                  Nhập sin(30) ở chế độ DEG hoặc sin(π/6) ở chế độ RAD. Dùng dấu
                  phẩy hoặc dấu chấm cho số thập phân. Nhập root(8;3) để tính
                  căn bậc ba.
                </p>
                <p>
                  Phím CALC thay giá trị x. Phím ∫ tính gần đúng tích phân trên
                  đoạn liên tục. Phím S⇔D đổi giữa số thập phân và phân số đơn
                  giản.
                </p>
              </>
            ) : null}
            {panel === "history" ? (
              history.length ? (
                history.map((item, i) => (
                  <button
                    className="calc-entry"
                    type="button"
                    key={item.expression + item.mode}
                    onClick={() => recall(i)}
                  >
                    {item.expression} ≈ {item.display} · {item.mode}
                  </button>
                ))
              ) : (
                <p>Chưa có phép tính nào.</p>
              )
            ) : null}
            {panel === "variable" || panel === "integral" ? (
              <>
                {panel === "integral" ? (
                  <>
                    <label>
                      Hàm số theo x
                      <input
                        autoFocus
                        className="math-input"
                        maxLength={1024}
                        value={source}
                        onChange={(e) => {
                          resetResult();
                          setSource(e.target.value);
                        }}
                      />
                    </label>
                    {["Cận dưới", "Cận trên"].map((name, i) => (
                      <label key={name}>
                        {name}
                        <input
                          className="math-input"
                          maxLength={128}
                          value={bounds[i]}
                          onChange={(e) =>
                            setBounds(
                              bounds.map((v, j) =>
                                i === j ? e.target.value : v,
                              ),
                            )
                          }
                        />
                      </label>
                    ))}
                  </>
                ) : (
                  <label>
                    Giá trị của x
                    <input
                      className="math-input"
                      autoFocus
                      inputMode="decimal"
                      maxLength={64}
                      value={x}
                      onChange={(e) => setX(e.target.value)}
                    />
                  </label>
                )}
                <button className="primary" type="submit">
                  Tính kết quả
                </button>
              </>
            ) : null}
          </section>
        ) : null}
      </section>
      {notice || help ? (
        <p className="calc-notice" role="status">
          {notice || help}
        </p>
      ) : null}
      <div className="calc-actions">
        <button
          type="button"
          title="Lịch sử tính"
          aria-label="Lịch sử tính"
          aria-expanded={panel === "history"}
          onClick={() => toggle("history")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 4v6h6M3 10a9 9 0 1 1 2 8m7-11v5l3 2" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Sao chép kết quả"
          title="Sao chép kết quả"
          disabled={!value}
          onClick={() => void copy()}
        >
          <Icon name="copy" />
          Sao chép
        </button>
        <button
          className="primary"
          type="button"
          disabled={!value || readOnly}
          onClick={() => {
            if (value)
              setNotice(
                onInsert("≈ " + display)
                  ? "Đã chèn kết quả."
                  : "Không chèn được kết quả vào trang này.",
              );
          }}
        >
          <Icon name="plus" />
          Chèn kết quả
        </button>
      </div>
    </form>
  );
}
