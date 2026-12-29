import type { BoardEngine } from "../modules/board/engine.ts";
type Command = {
  id: string;
  label: string;
  keys?: string[];
  run: () => void;
  enabled: () => boolean;
};
/** One shortcut and menu dispatch point; editable/IME contexts keep native keys. */
export class CommandRegistry {
  #engine: BoardEngine;
  #commands = new Map<string, Command>();
  #composing = false;
  constructor(engine: BoardEngine) {
    this.#engine = engine;
    const e = engine.editing,
      selected = () => e.state.selected.length > 0,
      writable = () =>
        !engine.state.readOnly && !engine.session.state.presentation,
      edit = () => selected() && writable();
    const add = (
      id: string,
      label: string,
      run: () => void,
      keys?: string[],
      enabled: () => boolean = writable,
    ) => this.#commands.set(id, { id, label, run, keys, enabled });
    add(
      "undo",
      "Hoàn tác",
      () => engine.undo(),
      ["mod+z"],
      () => writable() && engine.state.canUndo,
    );
    add(
      "redo",
      "Làm lại",
      () => engine.redo(),
      ["mod+shift+z", "mod+y"],
      () => writable() && engine.state.canRedo,
    );
    add(
      "select",
      "Chọn",
      () => engine.setTool("select"),
      ["v"],
      () => true,
    );
    add("pen", "Bút viết", () => engine.setTool("draw"), ["p"]);
    add("highlight", "Bút đánh dấu", () => engine.setTool("highlight"), [
      "shift+p",
    ]);
    add("erase", "Tẩy cả nét", () => engine.setTool("eraser"), ["e"]);
    add("partial", "Tẩy một phần", () => engine.setTool("partial_eraser"), [
      "shift+e",
    ]);
    add(
      "hand",
      "Di chuyển bảng",
      () => engine.setTool("hand"),
      ["h"],
      () => true,
    );
    add("text", "Văn bản", () => engine.setTool("text"), ["t"]);
    add("shapes", "Hình vẽ", () => engine.setTool("geo"), ["r"]);
    add(
      "copy",
      "Sao chép",
      () => void engine.clipboard.copy(),
      ["mod+c"],
      selected,
    );
    add("cut", "Cắt", () => void engine.clipboard.copy(true), ["mod+x"], edit);
    add("paste", "Dán", () => void engine.clipboard.paste(), ["mod+v"]);
    add("duplicate", "Nhân bản", () => e.duplicate(), ["mod+d"], edit);
    add("delete", "Xóa", () => e.delete(), ["Delete", "Backspace"], edit);
    add(
      "all",
      "Chọn tất cả",
      () => e.selectAll(),
      ["mod+a"],
      () => true,
    );
    add(
      "escape",
      "Bỏ chọn",
      () => {
        engine.escape();
      },
      ["Escape"],
      () => true,
    );
    add(
      "group",
      "Nhóm",
      () => e.group(),
      ["mod+g"],
      () => writable() && e.state.selected.length > 1,
    );
    add(
      "ungroup",
      "Bỏ nhóm",
      () => e.ungroup(),
      ["mod+shift+g"],
      () => writable() && e.state.selected.some((s) => s.type === "group"),
    );
    add("front", "Đưa lên trên cùng", () => e.arrange(true), undefined, edit);
    add("back", "Đưa xuống dưới cùng", () => e.arrange(false), undefined, edit);
    add(
      "fit",
      "Vừa nội dung",
      () => engine.zoom("fit"),
      undefined,
      () => true,
    );
    add(
      "equation",
      "Sửa công thức",
      () => e.editEquation(),
      ["Enter"],
      () =>
        writable() &&
        e.state.selected.length === 1 &&
        e.state.selected[0].type === "equation",
    );
    add(
      "math-figure",
      "Sửa hình toán học",
      () => e.editMathFigure(),
      ["Enter"],
      () =>
        writable() &&
        e.state.selected.length === 1 &&
        e.state.selected[0].type === "math-figure" &&
        !e.state.selected[0].isLocked,
    );
  }
  register(
    id: string,
    label: string,
    run: () => void,
    keys: string[],
    enabled: () => boolean = () => true,
  ) {
    const command = { id, label, run, keys, enabled };
    this.#commands.set(id, command);
    return () => {
      if (this.#commands.get(id) === command) this.#commands.delete(id);
    };
  }
  execute(id: string) {
    const command = this.#commands.get(id);
    if (command?.enabled()) command.run();
  }
  entries(ids: string[]) {
    return ids
      .map((id) => this.#commands.get(id))
      .filter((v): v is Command => !!v)
      .map((c) => ({ id: c.id, label: c.label, enabled: c.enabled() }));
  }
  shortcuts() {
    return [...this.#commands.values()]
      .filter((command) => command.keys?.length)
      .map((command) => ({
        id: command.id,
        label: command.label,
        keys: [...command.keys!],
        enabled: command.enabled(),
      }));
  }
  install() {
    const abort = new AbortController(),
      opts = { capture: true, signal: abort.signal };
    window.addEventListener(
      "compositionstart",
      () => {
        this.#composing = true;
      },
      opts,
    );
    window.addEventListener(
      "compositionend",
      () => {
        this.#composing = false;
      },
      opts,
    );
    window.addEventListener(
      "blur",
      () => {
        this.#composing = false;
      },
      { signal: abort.signal },
    );
    window.addEventListener(
      "keydown",
      (e) => {
        // Alt and AltGraph belong to the browser or keyboard layout.
        if (e.altKey || e.isComposing || this.#composing || e.keyCode === 229)
          return;
        const target = e.target instanceof Element ? e.target : null;
        // SVG buttons rely on their own key handlers. Native buttons still activate by default.
        if (target?.closest('dialog svg [role="button"]')) return;
        if (
          (e.key === "Enter" || e.key === " ") &&
          target?.closest('button,a[href],summary,[role="button"]')
        ) {
          e.stopImmediatePropagation();
          return;
        }
        if (
          e.key === "Escape" &&
          target?.closest(
            'details[open], [data-adaptive-menu][data-open="true"], [data-board-controls]',
          )
        )
          return;
        // Virtualized thumbnails manage focus across rows that are not mounted yet.
        if (
          target?.closest(".page-preview-button") &&
          ["Home", "End", "ArrowUp", "ArrowDown"].includes(e.key) &&
          !e.ctrlKey &&
          !e.metaKey
        )
          return;
        if (target?.closest("[data-board-controls]")) {
          // Keep page-control keys out of both our commands and SDK shortcuts.
          // Native button/select behavior still runs because default is retained.
          e.stopImmediatePropagation();
          return;
        }
        const editable = target?.closest(
          'dialog,input,textarea,select,[role="menu"],[contenteditable="true"]',
        );
        const reading =
          target?.closest("[data-pdf-reading]") ??
          (!editable &&
          this.#engine.surface === "main" &&
          this.#engine.session.state.reading
            ? document.querySelector("[data-pdf-reading]")
            : null);
        if (reading) {
          // The SDK also installs document keyboard handlers. Stop before those
          // handlers while retaining native text selection/copy defaults.
          e.stopImmediatePropagation();
          if (e.key === "Escape") {
            e.preventDefault();
            this.#engine.session.setReading(false);
            this.#engine.pages.editor.focus();
          } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
            e.preventDefault();
            const text = reading.querySelector(
              '[data-testid="pdf-text-layer"]',
            );
            if (text) {
              const range = document.createRange();
              range.selectNodeContents(text);
              const selection = window.getSelection();
              selection?.removeAllRanges();
              selection?.addRange(range);
            }
          } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
            e.preventDefault();
            this.execute("download");
          }
          return;
        }
        if (target?.closest('dialog,input,textarea,select,[role="menu"]'))
          return;
        if (target?.closest('[contenteditable="true"]')) {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopImmediatePropagation();
            this.#engine.editing.textDone();
          }
          return;
        }
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        const chord = `${e.ctrlKey || e.metaKey ? "mod+" : ""}${e.shiftKey ? "shift+" : ""}${key}`;
        const command = [...this.#commands.values()].find((c) =>
          c.keys?.includes(chord),
        );
        if (command) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (command.enabled()) command.run();
        }
        // Prevent vendor-only tools until their controlled product adapters exist.
        else if (!e.ctrlKey && !e.metaKey && !e.altKey && /^[a-z]$/.test(key))
          e.stopPropagation();
      },
      opts,
    );
    return () => abort.abort();
  }
}
