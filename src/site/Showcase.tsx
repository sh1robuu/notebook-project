import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ProductImage } from "./ProductImage.tsx";

const views = [
  {
    id: "viet-tay",
    label: "Viết tay",
    image: "geometry",
    title: "Viết và vẽ ngay trên bảng",
    text: "Chọn màu và độ dày nét bút. Vẽ hình, thêm công thức rồi viết lời giải ngay bên cạnh.",
    alt: "Tam giác có chú thích và công thức tính diện tích.",
  },
  {
    id: "nhap",
    label: "Bảng nháp",
    image: "scratchpad",
    title: "Thử một hướng giải khác",
    text: "Mở bảng nháp cạnh bảng chính để tính toán hoặc giải thích thêm. Đổi trang bài giảng vẫn giữ nguyên phần nháp.",
    alt: "Hình vuông minh họa bình phương của một tổng và các bước khai triển trên bảng nháp.",
  },
  {
    id: "pdf",
    label: "PDF",
    image: "pdf",
    title: "Ghi chú ngay trên tài liệu",
    text: "Dùng trang PDF làm nền để khoanh ý chính, gạch chân dữ kiện hoặc viết lời giải bên cạnh đề bài.",
    alt: "Trang PDF về đường tròn và dây cung, có lời giải màu đỏ trên bảng.",
  },
  {
    id: "word",
    label: "Word",
    image: "word",
    title: "Soạn trước, giảng từng phần",
    text: "Chỉnh văn bản và công thức trong tài liệu Word, rồi chia bài thành từng phần để giảng.",
    alt: "Bài Word đã biên soạn trên bảng với phân số, căn thức và công thức có thể chỉnh nguồn.",
  },
  {
    id: "slides",
    label: "PowerPoint",
    image: "pptx",
    title: "Viết lên trang chiếu",
    text: "Mở tệp PPTX, chuyển trang và hiện nội dung từng bước. Viết lời giải hoặc đánh dấu trực tiếp trên trang chiếu.",
    alt: "Trang chiếu PowerPoint trong Noteboard với nút chuyển nội dung và phần chú thích.",
  },
  {
    id: "toan",
    label: "Toán học",
    image: "overview",
    title: "Từ hàm số đến đồ thị",
    text: "Nhập biểu thức, vẽ đồ thị, tính bằng máy tính khoa học và lập bảng biến thiên.",
    alt: "Đồ thị hàm bậc hai cùng tọa độ đỉnh và giao điểm với trục hoành.",
  },
] as const;

const symbols = {
  "viet-tay": "m4 16 12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4M13 20h8",
  nhap: "M9 4h11v13h-3M4 8h12v13H4zM7 12h6m-6 4h4",
  pdf: "M5 8V3h10l4 4v1m-5-5v5h5M3 19v-8h2a2 2 0 0 1 0 4H3m7-4v8h1a4 4 0 0 0 0-8zM18 19v-8h4m-4 4h3",
  word: "M6 7V3h14v18H6v-3M4 9l2 7 3-7 3 7 2-7m2-2h1m-1 5h1m-1 5h1",
  slides: "M2 4h20M4 4v12h16V4M9 21l3-5 3 5M8 12V9m4 3V7m4 5v-2",
  toan: "M4 4v16h17M8 15c5 0 5-10 12-10M8 6q2 10 12 10",
};

export function Showcase() {
  const [selected, setSelected] = useState(0);
  const preview = useRef<HTMLDialogElement>(null);
  const [fullSize, setFullSize] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const sync = () => {
      const chosen = new URLSearchParams(location.search).get("view");
      const index = views.findIndex((view) => view.id === chosen);
      setSelected(index < 0 ? 0 : index);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  function select(index: number) {
    setSelected(index);
    const url = new URL(location.href);
    url.searchParams.set("view", views[index].id);
    history.replaceState(null, "", url);
  }
  function move(event: KeyboardEvent, index: number) {
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? views.length - 1
          : event.key === "ArrowRight"
            ? (index + 1) % views.length
            : event.key === "ArrowLeft"
              ? (index + views.length - 1) % views.length
              : -1;
    if (next < 0) return;
    event.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  }
  const view = views[selected];
  return (
    <div className="showcase">
      <div
        className="showcase-tabs"
        role="tablist"
        aria-label="Khám phá bảng giảng"
      >
        {views.map((view, index) => (
          <button
            key={view.id}
            ref={(el) => {
              tabs.current[index] = el;
            }}
            role="tab"
            id={`tab-${view.id}`}
            aria-controls="view-panel"
            aria-selected={index === selected}
            tabIndex={index === selected ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={(event) => move(event, index)}
          >
            <svg
              width="21"
              height="21"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d={symbols[view.id]} />
            </svg>
            {view.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="view-panel"
        aria-labelledby={`tab-${view.id}`}
        tabIndex={0}
        className="showcase-panel"
      >
        <figure key={view.id} data-ui data-image={view.image}>
          <button
            type="button"
            className="expand-sample"
            aria-label={`Xem ảnh lớn – ${view.label}`}
            aria-haspopup="dialog"
            onClick={() => preview.current?.showModal()}
          >
            <ProductImage name={view.image} alt={view.alt} />
            <span aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                width="17"
                height="17"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />
              </svg>
            </span>
          </button>
        </figure>
        <div className="showcase-caption" aria-live="polite">
          <h3>{view.title}</h3>
          <p>{view.text}</p>
          <p className="compatibility">
            {view.id === "toan"
              ? "Mở Desmos trong mục Toán để khám phá đồ thị trực tuyến."
              : ["word", "slides"].includes(view.id)
                ? "Hãy xem trước khi dạy. Bố cục, công thức và hiệu ứng có thể khác bản gốc."
                : null}
          </p>
          <a href="/app" className="text-link">
            Mở bảng để thử <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
      <dialog
        ref={preview}
        className="sample-dialog"
        aria-label={view.title}
        onClose={() => setFullSize(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className="sample-controls">
          <strong>{view.label}</strong>
          <button type="button" onClick={() => setFullSize(!fullSize)}>
            {fullSize ? "Vừa màn hình" : "Phóng to"}
          </button>
          <button type="button" onClick={() => preview.current?.close()}>
            Đóng
          </button>
        </div>
        <div
          className="sample-scroll"
          data-zoom={fullSize}
          key={String(fullSize)}
          tabIndex={0}
        >
          <img
            src={`/product/${view.image}.webp`}
            width="1440"
            height="900"
            alt={view.alt}
            loading="lazy"
          />
        </div>
      </dialog>
    </div>
  );
}
