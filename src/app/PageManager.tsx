function pageLabel(name: string) {
  return name.replace(/^Page (\d+)$/, "Trang $1");
}
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { useValue } from "tldraw";
import type { TLPageId } from "tldraw";
import type { BoardEngine } from "../modules/board/engine.ts";
import { paperColors } from "../modules/board/pages.ts";
import { MAX_PAGES } from "../modules/workspace/contracts.ts";
import { validatePaper } from "../modules/workspace/lesson-view.ts";
import type { Paper } from "../modules/workspace/lesson-view.ts";
import { Icon } from "./Icon.tsx";
import "./page-manager.css";
import { PageGap } from "./PageGap.tsx";

const dockedQuery = "(min-width: 1025px)";
const rowHeight = 110;
const subscribeEmpty = () => () => {};
const empty = () => undefined;
const isDocked = () => window.matchMedia(dockedQuery).matches;
function subscribeDocked(listener: () => void) {
  const query = window.matchMedia(dockedQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

type PageUI = {
  engine: BoardEngine;
  open: boolean;
  docked: boolean;
  available: boolean;
  setOpen: (open: boolean) => void;
  confirmDelete: (id: TLPageId) => void;
  requestSettings: () => void;
  settingsRequest: number;
};
const PageContext = createContext<PageUI | undefined>(undefined);

export function PageManager({
  engine,
  children,
}: {
  engine?: BoardEngine;
  children: ReactNode;
}) {
  const session = engine?.session;
  const state = useSyncExternalStore(
    session?.subscribe ?? subscribeEmpty,
    session?.getSnapshot ?? empty,
  );
  const docked = useSyncExternalStore(subscribeDocked, isDocked, () => false);
  const [railPreference, setRailPreference] = useState<boolean | null>(null);
  const [deleting, setDeleting] = useState<TLPageId | null>(null);
  const [settingsRequest, setSettingsRequest] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const available =
    !!state &&
    !state.view.hidden.pages &&
    !state.presentation &&
    state.laser === null;
  const open = available && (railPreference ?? docked);
  const requestSettings = useCallback(
    () => setSettingsRequest((value) => value + 1),
    [],
  );
  const context = useMemo(
    () =>
      engine
        ? {
            engine,
            open,
            docked,
            available,
            setOpen: setRailPreference,
            confirmDelete: setDeleting,
            requestSettings,
            settingsRequest,
          }
        : undefined,
    [engine, open, docked, available, requestSettings, settingsRequest],
  );
  useEffect(() => {
    if (deleting) dialog.current?.showModal();
    else dialog.current?.close();
  }, [deleting]);
  useEffect(() => {
    if (
      !engine ||
      !window.matchMedia("(min-width: 1600px) and (pointer: fine)").matches
    )
      return;
    const { lesson, readOnly } = engine.session.workspace;
    if (
      readOnly ||
      lesson.revision !== 0 ||
      lesson.view.layout.open ||
      lesson.view.mainCameras[lesson.pageId]
    )
      return;
    const editor = engine.pages.editor;
    if (validatePaper(editor.getCurrentPage().meta.paper).pattern !== "ruled")
      return;
    // Wait for the board and rail to receive their real dimensions. A restored
    // camera or any user input wins over the initial display preference.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        const camera = editor.getCamera();
        if (
          engine.currentPageId() === lesson.pageId &&
          !engine.isPointing() &&
          !editor.getCurrentPageShapeIds().size &&
          camera.x === 0 &&
          camera.y === 0 &&
          camera.z === 1
        )
          engine.pages.fitWidth();
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [engine]);
  return (
    <PageContext.Provider value={context}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="delete-page-title"
        onCancel={() => setDeleting(null)}
      >
        <h2 id="delete-page-title">Xóa trang này?</h2>
        <p>
          Mọi đối tượng trên trang sẽ bị xóa. Bảng nháp vẫn được giữ nguyên. Bạn
          có thể hoàn tác trước khi đóng bài giảng.
        </p>
        <div className="dialog-actions">
          <button onClick={() => setDeleting(null)}>Hủy</button>
          <button
            className="danger"
            onClick={() => {
              if (deleting) engine?.pages.remove(deleting);
              setDeleting(null);
            }}
          >
            Xóa trang
          </button>
        </div>
      </dialog>
    </PageContext.Provider>
  );
}

function usePages(engine: BoardEngine) {
  const editor = engine.pages.editor;
  const pages = useValue("lesson pages", () => editor.getPages(), [editor]);
  const current = useValue("selected page", () => editor.getCurrentPage(), [
    editor,
  ]);
  const readonly = useValue("page writable", () => editor.getIsReadonly(), [
    editor,
  ]);
  return {
    pages,
    current,
    index: pages.findIndex((page) => page.id === current.id),
    readonly,
  };
}

export function PageRailToggle() {
  const ui = useContext(PageContext);
  if (!ui?.available) return null;
  const name = ui.open ? "Ẩn danh sách trang" : "Hiện danh sách trang";
  return (
    <button
      type="button"
      className="page-icon-control page-rail-toggle"
      title={name}
      aria-label={name}
      aria-expanded={ui.open}
      aria-controls={ui.open ? "page-thumbnail-rail" : undefined}
      data-board-controls
      onClick={() => ui.setOpen(!ui.open)}
    >
      <Icon name={ui.open ? "panelLeftClose" : "panelLeftOpen"} />
    </button>
  );
}

export function PageThumbnailRail() {
  const ui = useContext(PageContext);
  return ui?.open ? <ThumbnailRail ui={ui} /> : null;
}

function ThumbnailRail({ ui }: { ui: PageUI }) {
  const { engine, docked, confirmDelete, requestSettings, setOpen } = ui;
  const { pages, current, index, readonly } = usePages(engine);
  const scroller = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<number | null>(null);
  const [view, setView] = useState({ top: 0, height: 0 });
  useEffect(() => {
    const node = scroller.current!;
    const observer = new ResizeObserver(() => {
      setView({ top: node.scrollTop, height: node.clientHeight });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = scroller.current!;
    const start = index * rowHeight;
    if (start < node.scrollTop) node.scrollTop = start;
    else if (start + rowHeight > node.scrollTop + node.clientHeight)
      node.scrollTop = start + rowHeight - node.clientHeight;
  }, [current.id, index]);
  const first = Math.max(0, Math.floor(view.top / rowHeight));
  const last = Math.min(
    pages.length,
    first + Math.max(2, Math.ceil(view.height / rowHeight) + 1),
  );
  useLayoutEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    const item = scroller.current?.querySelector<HTMLButtonElement>(
      '[aria-posinset="' + target + '"] button',
    );
    if (item) {
      pendingFocus.current = null;
      item.focus({ preventScroll: true });
    }
  }, [view]);
  return (
    <aside
      className="page-rail"
      id="page-thumbnail-rail"
      aria-label="Ảnh thu nhỏ các trang"
      data-board-controls
      onKeyDown={(event) => {
        if (event.key !== "Escape" || docked) return;
        event.preventDefault();
        setOpen(false);
        document.querySelector<HTMLButtonElement>(".page-rail-toggle")?.focus();
      }}
    >
      <div className="page-rail-heading">
        <span>
          Trang <small>{pages.length}</small>
        </span>
        <AddPage
          engine={engine}
          disabled={readonly || pages.length >= MAX_PAGES}
        />
      </div>
      <div
        ref={scroller}
        className="page-list"
        role="list"
        aria-label="Xem trước các trang"
        onScroll={(event) => {
          const top = event.currentTarget.scrollTop;
          setView((previous) => ({ ...previous, top }));
        }}
      >
        <div
          className="page-preview-track"
          style={{ height: pages.length * rowHeight }}
        >
          {pages.slice(first, last).map((page, offset) => {
            const number = first + offset + 1;
            return (
              <div
                className="page-preview-row"
                role="listitem"
                aria-posinset={number}
                aria-setsize={pages.length}
                key={page.id}
                style={{ top: (number - 1) * rowHeight, height: rowHeight }}
              >
                <button
                  type="button"
                  className="page-preview-button"
                  title={pageLabel(page.name)}
                  aria-label={`Trang ${number} · ${pageLabel(page.name)}`}
                  aria-current={page.id === current.id ? "page" : undefined}
                  onKeyDown={(event) => {
                    if (event.altKey || event.ctrlKey || event.metaKey) return;
                    const target = new Map([
                      ["ArrowUp", Math.max(1, number - 1)],
                      ["ArrowDown", Math.min(pages.length, number + 1)],
                      ["Home", 1],
                      ["End", pages.length],
                    ]).get(event.key);
                    const list = scroller.current;
                    if (!target || !list) return;
                    event.preventDefault();
                    event.stopPropagation();
                    pendingFocus.current = target;
                    const bottom = target * rowHeight;
                    list.scrollTop = Math.min(
                      bottom - rowHeight,
                      Math.max(list.scrollTop, bottom - list.clientHeight),
                    );
                    setView({ top: list.scrollTop, height: list.clientHeight });
                  }}
                  onClick={(event) => {
                    engine.pages.navigate(page.id);
                    if (!docked) {
                      setOpen(false);
                      if (event.detail === 0)
                        document
                          .querySelector<HTMLButtonElement>(".page-rail-toggle")
                          ?.focus();
                    }
                  }}
                  onContextMenu={(event) => {
                    if (readonly) return;
                    event.preventDefault();
                    if (page.id !== current.id) engine.pages.navigate(page.id);
                    if (!docked) setOpen(false);
                    requestSettings();
                  }}
                >
                  <Preview engine={engine} id={page.id} number={number} />
                  <span className="page-number">{number}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
      {!readonly ? (
        <div
          className="page-rail-actions"
          role="group"
          aria-label="Thao tác với trang đã chọn"
        >
          <PageButton
            name="Di chuyển trang đã chọn lên trên"
            icon="up"
            disabled={index === 0}
            onClick={() => engine.pages.move(-1)}
          />
          <PageButton
            name="Di chuyển trang đã chọn xuống dưới"
            icon="down"
            disabled={index === pages.length - 1}
            onClick={() => engine.pages.move(1)}
          />
          <PageButton
            name="Xóa trang đã chọn"
            icon="trash"
            disabled={pages.length === 1}
            onClick={() => confirmDelete(current.id)}
          />
        </div>
      ) : null}
    </aside>
  );
}

export function PageNavigation() {
  const ui = useContext(PageContext);
  return ui ? <Navigation ui={ui} /> : null;
}

function Navigation({ ui }: { ui: PageUI }) {
  const { engine, available, open } = ui;
  const { pages, current, index, readonly } = usePages(engine);
  return (
    <nav
      className="page-navigation"
      aria-label="Các trang bài giảng"
      data-board-controls
    >
      <PageButton
        name="Trang trước"
        icon="previousBuild"
        disabled={index === 0}
        onClick={() => engine.pages.step(-1)}
      />
      <span data-testid="page-position" aria-live="polite">
        <span className="page-position-full">
          Trang {index + 1} trên {pages.length}
        </span>
        <span className="page-position-short" aria-hidden="true">
          {index + 1}/{pages.length}
        </span>
      </span>
      <PageButton
        name="Trang sau"
        icon="nextBuild"
        disabled={index === pages.length - 1}
        onClick={() => engine.pages.step(1)}
      />
      <select
        className="page-jump"
        title="Đến trang"
        aria-label="Đến trang"
        value={current.id}
        onChange={(event) =>
          engine.pages.navigate(event.target.value as TLPageId)
        }
      >
        {pages.map((page, pageIndex) => (
          <option key={page.id} value={page.id}>
            {pageIndex + 1} · {pageLabel(page.name)}
          </option>
        ))}
      </select>
      {available ? (
        <>
          {!open ? (
            <AddPage
              engine={engine}
              disabled={readonly || pages.length >= MAX_PAGES}
            />
          ) : null}
          <PageSettings ui={ui} />
        </>
      ) : null}
    </nav>
  );
}

function PageButton({
  name,
  icon,
  disabled,
  onClick,
}: {
  name: string;
  icon: Parameters<typeof Icon>[0]["name"];
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="page-icon-control"
      title={name}
      aria-label={name}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name={icon} />
    </button>
  );
}

function AddPage({
  engine,
  disabled,
}: {
  engine: BoardEngine;
  disabled: boolean;
}) {
  return (
    <PageButton
      name="Thêm trang"
      icon="pagePlus"
      disabled={disabled}
      onClick={() => engine.pages.add()}
    />
  );
}

function PageSettings({ ui }: { ui: PageUI }) {
  const { engine, settingsRequest, confirmDelete } = ui;
  const { pages, current, index, readonly } = usePages(engine);
  const paper = validatePaper(current.meta.paper);
  const session = engine.session;
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const lastRequest = useRef(settingsRequest);
  useEffect(() => {
    if (settingsRequest === lastRequest.current) return;
    lastRequest.current = settingsRequest;
    if (details.current) details.current.open = true;
    summary.current?.focus();
  }, [settingsRequest]);
  const [gapPage, setGapPage] = useState<TLPageId>();
  const standard = ["794,1123", "960,1280"].includes(
    [paper.width, paper.height].sort((a, b) => a - b).join(","),
  );
  const paperDisabled = readonly || paper.kind !== "blank";
  const settings = (
    <details className="page-options" ref={details} data-tool-disclosure>
      <summary
        className="page-icon-control"
        role="button"
        title="Cài đặt trang"
        aria-label="Cài đặt trang"
        ref={summary}
      >
        <Icon name="more" />
      </summary>
      <div className="page-settings" role="group" aria-label="Tùy chọn trang">
        <div className="page-settings-heading">
          <Icon name="notebook" />
          <strong>Trang {index + 1}</strong>
          <PageButton
            name="Đóng cài đặt trang"
            icon="close"
            onClick={() => {
              if (details.current) details.current.open = false;
              summary.current?.focus();
            }}
          />
        </div>
        <div className="page-settings-actions">
          <button
            type="button"
            title="Vừa chiều rộng trang"
            aria-label="Vừa chiều rộng trang"
            onClick={() => {
              engine.cancel();
              engine.pages.fitWidth();
            }}
          >
            <Icon name="fitWidth" />
            Vừa chiều rộng
          </button>
          <button
            type="button"
            disabled={readonly || pages.length >= MAX_PAGES}
            onClick={() => engine.pages.duplicate()}
          >
            <Icon name="duplicate" />
            Nhân bản trang
          </button>
          <button
            type="button"
            disabled={readonly || index === 0}
            onClick={() => engine.pages.move(-1)}
          >
            <Icon name="moveUp" />
            Chuyển lên
          </button>
          <button
            type="button"
            disabled={readonly || index === pages.length - 1}
            onClick={() => engine.pages.move(1)}
          >
            <Icon name="moveDown" />
            Chuyển xuống
          </button>
          <button
            type="button"
            className="page-gap-action"
            disabled={paperDisabled || !engine.pages.writable}
            onClick={() => {
              engine.cancel();
              if (details.current) details.current.open = false;
              setGapPage(current.id);
            }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 3h16M4 21h16M12 6v12M9 9l3-3 3 3M9 15l3 3 3-3" />
            </svg>
            Chèn khoảng trống
          </button>
        </div>
        <div className="page-paper-fields">
          <label>
            Kiểu giấy
            <span className="paper-choice">
              <span
                aria-hidden="true"
                data-pattern={paper.pattern ?? "blank"}
              />
              <select
                aria-label="Kiểu giấy"
                disabled={paperDisabled}
                value={paper.pattern ?? "blank"}
                onChange={(event) => {
                  const pattern = event.target.value as
                    "blank" | NonNullable<Paper["pattern"]>;
                  engine.pages.paper({
                    pattern: pattern === "blank" ? undefined : pattern,
                    titleGuide: pattern === "ruled" && !!paper.titleGuide,
                  });
                }}
              >
                <option value="blank">Giấy trắng trơn</option>
                <option value="ruled">Kẻ ngang</option>
                <option value="grid">Ô vuông</option>
                <option value="dotted">Chấm bi</option>
              </select>
            </span>
          </label>
          {paper.pattern === "ruled" ? (
            <label>
              Khung tiêu đề
              <input
                type="checkbox"
                className="editor-switch"
                checked={!!paper.titleGuide}
                disabled={paperDisabled}
                onChange={(event) =>
                  engine.pages.paper({ titleGuide: event.target.checked })
                }
              />
            </label>
          ) : null}
          <label>
            Màu giấy
            <span className="paper-choice">
              <span
                aria-hidden="true"
                style={{ backgroundColor: paperColors[paper.color] }}
              />
              <select
                aria-label="Màu giấy"
                disabled={paperDisabled}
                value={paper.color}
                onChange={(event) =>
                  engine.pages.paper({
                    color: event.target.value as Paper["color"],
                  })
                }
              >
                <option value="white">Trắng</option>
                <option value="dark">Tối</option>
                <option value="green">Xanh lá</option>
              </select>
            </span>
          </label>
          <label>
            Khổ giấy
            <select
              aria-label="Khổ giấy"
              disabled={paperDisabled}
              value={
                paper.kind !== "blank"
                  ? paper.kind
                  : !standard
                    ? "custom"
                    : Math.min(paper.width, paper.height) === 794
                      ? "a4"
                      : "board"
              }
              onChange={(event) => {
                const [longEdge, shortEdge] =
                  event.target.value === "a4" ? [1123, 794] : [1280, 960];
                engine.pages.paper(
                  paper.width < paper.height
                    ? { width: shortEdge, height: longEdge }
                    : { width: longEdge, height: shortEdge },
                );
              }}
            >
              {paper.kind !== "blank" ? (
                <option value={paper.kind}>
                  {paper.kind === "pdf" ? "PDF" : "Trang chiếu"} ·{" "}
                  {Math.round(paper.width)} × {Math.round(paper.height)}
                </option>
              ) : null}
              {!standard && paper.kind === "blank" && (
                <option value="custom" disabled>
                  {paper.width} × {paper.height}
                </option>
              )}
              <option value="board">Bảng · 1280 × 960</option>
              <option value="a4">A4 · 1123 × 794</option>
            </select>
          </label>
          <label>
            Hướng giấy
            <span className="paper-choice">
              <Icon
                name={paper.width >= paper.height ? "landscape" : "portrait"}
              />
              <select
                aria-label="Hướng giấy"
                disabled={paperDisabled}
                value={paper.width >= paper.height ? "landscape" : "portrait"}
                onChange={(event) => {
                  if (
                    (event.target.value === "landscape") !==
                    paper.width >= paper.height
                  )
                    engine.pages.paper({
                      width: paper.height,
                      height: paper.width,
                    });
                }}
              >
                <option value="landscape">Ngang</option>
                <option value="portrait">Dọc</option>
              </select>
            </span>
          </label>
          {paper.kind === "blank" ? (
            <p>
              Đường kẻ chỉ hiện trong bài giảng, không xuất ra PDF hoặc PNG.
            </p>
          ) : (
            <p>Trang nhập từ tài liệu giữ nguyên định dạng gốc.</p>
          )}
        </div>
        <label className="page-extension">
          <span>
            Vuốt để thêm trang
            <small>Vuốt lên ở trang cuối để thêm trang trắng.</small>
          </span>
          <input
            className="editor-switch"
            type="checkbox"
            aria-label="Vuốt để thêm trang"
            disabled={
              paperDisabled ||
              index !== pages.length - 1 ||
              pages.length >= MAX_PAGES
            }
            checked={state.extension}
            onChange={(event) => {
              session.activate("main");
              session.armExtension(event.target.checked);
            }}
          />
        </label>
        <button
          type="button"
          className="page-remove"
          disabled={readonly || pages.length === 1}
          onClick={() => confirmDelete(current.id)}
        >
          <Icon name="trash" />
          Xóa trang
        </button>
      </div>
    </details>
  );
  return (
    <>
      {settings}
      {gapPage === current.id && !paperDisabled && (
        <PageGap
          pages={engine.pages}
          close={() => {
            setGapPage(undefined);
            summary.current?.focus();
          }}
        />
      )}
    </>
  );
}

function Preview({
  engine,
  id,
  number,
}: {
  engine: BoardEngine;
  id: TLPageId;
  number: number;
}) {
  const version = useSyncExternalStore(
    engine.previews.subscribe,
    engine.previews.getSnapshot,
  );
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const abort = new AbortController();
    void engine.previews.get(id, abort.signal).then((value) => {
      if (!abort.signal.aborted && value) setUrl(value);
    });
    return () => abort.abort();
  }, [engine, id, version]);
  return (
    <span className="page-preview-frame">
      {url ? (
        <img
          alt={`Xem trước trang ${number}`}
          src={url}
          width={112}
          height={83}
          draggable={false}
        />
      ) : (
        <span className="page-preview-pending" aria-hidden="true">
          Đang tải…
        </span>
      )}
    </span>
  );
}
