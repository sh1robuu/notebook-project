import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ProductImage } from "./ProductImage.tsx";

const views = [
  {
    id: "viet-tay",
    label: "Viết tay",
    image: "geometry",
    title: "Viết và vẽ ngay trên bảng",
    text: "Đổi màu, độ dày của bút và viết tay trên trang vở. Thêm hình vẽ, văn bản rồi chuyển trang bằng hình thu nhỏ khi trình chiếu.",
    alt: "Tam giác có chú thích và công thức tính diện tích.",
  },
  {
    id: "nhap",
    label: "Nháp độc lập",
    image: "scratchpad",
    title: "Thử một hướng giải khác",
    text: "Mở nháp cạnh bảng chính để tính toán hoặc giải thích thêm. Đổi trang bài giảng vẫn giữ nguyên phần nháp.",
    alt: "Bảng chính và khung nháp độc lập mở cạnh nhau trong ứng dụng.",
  },
  {
    id: "pdf",
    label: "Dạy với PDF",
    image: "pdf",
    title: "Ghi chú ngay trên tài liệu",
    text: "Nhập PDF làm nền, viết và đánh dấu bằng các công cụ quen thuộc. Nội dung gốc được giữ trong tệp bài giảng.",
    alt: "PDF được nhập vào ứng dụng với nét đánh dấu màu đỏ trên trang.",
  },
  {
    id: "word",
    label: "Word và công thức",
    image: "word",
    title: "Soạn trước, giảng từng phần",
    text: "Mở tài liệu Word, sửa văn bản và công thức, rồi chia nội dung thành từng phần để trình bày khi giảng.",
    alt: "Bài Word đã biên soạn trên bảng với phân số, căn thức và công thức có thể chỉnh nguồn.",
  },
  {
    id: "slides",
    label: "PowerPoint",
    image: "pptx",
    title: "Trình chiếu và viết trên slide",
    text: "Mở tệp PPTX, chuyển slide và hiện nội dung từng bước. Viết lời giải hoặc đánh dấu trực tiếp trên slide.",
    alt: "Slide PowerPoint trong Noteboard với nút chuyển nội dung và phần chú thích.",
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

export function Showcase() {
  const [selected, setSelected] = useState(0);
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
        <figure data-ui data-image={view.image}>
          <ProductImage key={view.image} name={view.image} alt={view.alt} />
        </figure>
        <div className="showcase-caption" aria-live="polite">
          <h3>{view.title}</h3>
          <p>{view.text}</p>
          <p className="compatibility">
            {view.id === "toan"
              ? "Chỉ một số học liệu tương tác được hỗ trợ. Hãy kiểm tra bản xem trước GeoGebra và HTML trước khi dạy."
              : ["word", "pptx", "pdf"].includes(view.id)
                ? "Hãy kiểm tra bản xem trước DOCX và PPTX. Bố cục, công thức và hiệu ứng có thể khác bản gốc."
                : null}
          </p>
        </div>
      </div>
    </div>
  );
}
