import { classroomEnabled, participationEnabled } from "../config/classroom.ts";
import { Showcase } from "./Showcase.tsx";
import { SiteLayout, EditorAction, Arrow } from "./SiteLayout.tsx";
import { LessonPreview } from "./LessonPreview.tsx";
import { useEffect } from "react";

const questions = [
  [
    "Tôi có cần cài đặt Noteboard?",
    "Không. Bạn có thể mở bảng cá nhân trong trình duyệt mà không cần đăng nhập.",
  ],
  [
    "Mất mạng có tiếp tục viết được không?",
    "Có, nếu bảng đã tải và lưu đủ tài nguyên để dùng ngoại tuyến. Hãy mở bảng khi có mạng và kiểm tra trước giờ dạy. Phòng học trực tuyến và dịch vụ AI cần kết nối mạng.",
  ],
  [
    "Bài giảng được lưu ở đâu?",
    "Bảng cá nhân tự lưu trong hồ sơ trình duyệt trên máy đang dùng. Bài không tự chuyển sang máy hoặc tên miền khác. Hãy tải bản sao trước khi xóa dữ liệu trang web.",
  ],
  [
    "Có thể nhập PDF, Word và PowerPoint không?",
    "Có. Hãy xem trước PDF, DOCX và PPTX. Một số phông chữ, công thức cũ, hiệu ứng và bố cục Office có thể hiển thị khác bản gốc.",
  ],
  [
    "Học sinh có cần tài khoản không?",
    "Không cần tài khoản Google. Khi phòng mở, học sinh quét mã QR hoặc nhập mã mời và điền tên hiển thị.",
  ],
  [
    "Ai xem được bài học sinh nộp?",
    "Bài nộp được gửi lên máy chủ của lớp. Giáo viên có thể xem và chọn bài để trình chiếu hoặc chia sẻ khi tổ chức nhận xét. Hãy tránh đưa thông tin riêng tư vào bài.",
  ],
  [
    "Có cần cấu hình riêng cho AI không?",
    "Có. Quản trị viên cần bật dịch vụ và cấu hình nhà cung cấp. Giáo viên kiểm tra nội dung và giới hạn sử dụng trước khi mở hoạt động.",
  ],
  [
    "Tôi sao lưu và xuất bài bằng cách nào?",
    "Tải tệp .teachboard để mở và chỉnh sửa lại trên máy khác. Khi muốn gửi bản chỉ để xem, hãy xuất PDF hoặc PNG.",
  ],
];
export function LandingPage({ editorAvailable }: { editorAvailable: boolean }) {
  useEffect(() => {
    if (
      !("IntersectionObserver" in window) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting) {
            target.classList.add("arrived");
            observer.unobserve(target);
          }
        }
      },
      { threshold: 0.09 },
    );
    document
      .querySelectorAll("[data-arrive]")
      .forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return (
    <SiteLayout available={editorAvailable} home>
      <main id="noi-dung">
        <section
          className="hero site-frame"
          id="san-pham"
          aria-labelledby="hero-title"
        >
          <div className="hero-intro">
            <h1 id="hero-title">
              Bảng giảng cho
              <br />
              <em>
                mỗi tiết học
                <svg
                  viewBox="0 0 368 26"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M4 20 Q124 -3 362 10 Q170 7 58 23" />
                </svg>
              </em>
            </h1>
            <p>
              Viết tay, vẽ đồ thị và ghi chú lên tài liệu ngay trong trình
              duyệt. Mở thêm bảng nháp khi cả lớp muốn thử một cách giải khác.
            </p>
            <div className="hero-actions">
              <EditorAction available={editorAvailable} />
              <a className="text-link" href="#tinh-nang">
                Xem tính năng <Arrow />
              </a>
            </div>
            <small>Không cần cài đặt hay đăng nhập để viết bảng.</small>
          </div>
          <LessonPreview />
        </section>
        <section className="showcase-section" id="tinh-nang">
          <div className="site-frame" data-arrive>
            <h2>Trên bảng có gì?</h2>
            <Showcase />
          </div>
        </section>
        <section
          className="workflow-section site-frame"
          id="lop-hoc"
          data-arrive
        >
          <div className="workflow-copy">
            <h2>Cả lớp cùng giải bài</h2>
            <p>
              {classroomEnabled
                ? participationEnabled
                  ? "Giao bài ngay trong giờ học. Xem lời giải của từng em rồi chọn những cách làm khác nhau để cả lớp cùng thảo luận."
                  : "Mở phòng để học sinh tham gia bằng mã mời. Phiên bản này chưa hỗ trợ nộp bài."
                : "Phiên bản này chưa mở phòng học trực tuyến. Bạn vẫn có thể dùng bảng cá nhân để giảng bài."}
            </p>
            <a className="text-link" href="#bat-dau">
              {classroomEnabled ? "Cách vào lớp" : "Cách mở bảng"} <Arrow />
            </a>
          </div>
          <ol className="workflow-list">
            {(classroomEnabled
              ? [
                  "Giáo viên đăng nhập bằng Google và tạo phòng.",
                  "Học sinh quét mã QR hoặc nhập mã mời.",
                  ...(participationEnabled
                    ? [
                        "Học sinh gửi bài từ điện thoại hoặc máy tính.",
                        "Giáo viên chọn bài để trình chiếu.",
                      ]
                    : []),
                ]
              : [
                  "Mở bảng cá nhân trong trình duyệt.",
                  "Viết hoặc nhập tài liệu để bắt đầu bài giảng.",
                  "Tải bài giảng để giữ bản sao trên máy.",
                ]
            ).map((step, i) => (
              <li key={step}>
                <span aria-hidden="true">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>
        <section id="bat-dau" className="start-section">
          <div className="site-frame" data-arrive>
            <h2>Bạn muốn bắt đầu từ đâu?</h2>
            <div className="start-links">
              <a href={editorAvailable ? "/app" : "/help"}>
                Bảng cá nhân <Arrow />
                <span>
                  Viết ngay trên trình duyệt. Bài giảng tự lưu trên máy này.
                </span>
              </a>
              {classroomEnabled && (
                <>
                  <a href="/classroom">
                    Giáo viên <Arrow />
                    <span>
                      Đăng nhập bằng Google để tạo phòng và lấy mã mời.
                    </span>
                  </a>
                  <a href="/join">
                    Học sinh <Arrow />
                    <span>Nhập mã mời của thầy cô và điền tên để vào lớp.</span>
                  </a>
                </>
              )}
            </div>
          </div>
        </section>
        <section className="faq-section site-frame" id="hoi-dap" data-arrive>
          <div>
            <h2>Câu hỏi thường gặp</h2>
            <a href="/help" className="text-link">
              Đọc hướng dẫn <Arrow />
            </a>
          </div>
          <div className="faq-list">
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{a}</p>
              </details>
            ))}
            <details id="tro-giang">
              <summary>
                Ai duyệt nhận xét của AI?<span aria-hidden="true">+</span>
              </summary>
              <p>
                Khi bật trợ giảng AI, giáo viên kiểm tra câu hỏi, duyệt nhận xét
                và quyết định điểm cuối cùng.
              </p>
            </details>
          </div>
        </section>
        <section className="closing-section">
          <div className="site-frame closing-inner" data-arrive>
            <h2>Thử viết vài dòng lên bảng</h2>
            <EditorAction available={editorAvailable} />
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
