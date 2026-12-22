import { classroomEnabled, participationEnabled } from "../config/classroom.ts";
import { Showcase } from "./Showcase.tsx";
import { SiteLayout, EditorAction, Arrow } from "./SiteLayout.tsx";
import { ProductImage } from "./ProductImage.tsx";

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
const steps = [
  "Giáo viên đăng nhập Google và mở phòng.",
  "Học sinh quét mã QR hoặc nhập mã mời.",
  "Giáo viên giao bài cho lớp.",
  "Học sinh gửi bài làm từ thiết bị của mình.",
  "Giáo viên xem, so sánh và chọn bài để trình chiếu.",
];

export function LandingPage({ editorAvailable }: { editorAvailable: boolean }) {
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
              Bảng giảng dạy
              <br />
              <span>điện tử</span>
            </h1>
            <p>
              Noteboard giúp giáo viên viết bảng, trình bày bài giảng và tương
              tác với học sinh ngay trong tiết học.
            </p>
            <div className="hero-actions">
              <EditorAction available={editorAvailable} />
              <a className="text-link" href="#tinh-nang">
                Khám phá tính năng <Arrow />
              </a>
            </div>
          </div>
          <figure className="hero-picture" data-ui>
            <a
              href="/product/overview.webp"
              aria-label="Xem ảnh lớn của bảng giảng"
            >
              <ProductImage
                hero
                name="overview"
                alt="Bảng kẻ ngang với đồ thị parabol, lời giải và các nét bút chú thích."
              />
            </a>
          </figure>
        </section>
        <section className="site-frame showcase-section" id="tinh-nang">
          <h2>Từ nét bút đến bài giảng</h2>
          <Showcase />
        </section>
        <section className="workflow-section" id="lop-hoc">
          <div className="site-frame workflow-inner">
            <div>
              <h2>Cùng lớp chữa bài</h2>
              <p>
                {classroomEnabled
                  ? participationEnabled
                    ? "Mở phòng để học sinh tham gia từ điện thoại."
                    : "Bạn có thể mở phòng và mời học sinh. Tính năng giao và nhận bài chưa được bật ở đây."
                  : "Lớp học trực tuyến chưa được bật trên phiên bản này."}
              </p>
              <a href="#bat-dau" className="text-link">
                Cách vào lớp <Arrow />
              </a>
            </div>
            <ol className="workflow-list">
              {steps.map((step, i) => (
                <li key={step}>
                  <span aria-hidden="true">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="site-frame ai-section" id="tro-giang">
          <h2>Ai duyệt phản hồi của AI?</h2>
          <p>
            Khi dịch vụ AI được bật, giáo viên đặt mục tiêu và duyệt câu hỏi
            trước khi học sinh trả lời. AI có thể gợi ý nhận xét. Giáo viên kiểm
            tra kết quả và quyết định điểm cuối cùng.
          </p>
        </section>
        <section className="site-frame start-section" id="bat-dau">
          <h2>Bạn muốn bắt đầu từ đâu?</h2>
          <div>
            <a href={editorAvailable ? "/app" : "/help"}>
              Bảng cá nhân <Arrow />
              <span>Viết ngay trên trình duyệt, không cần tài khoản.</span>
            </a>
            {classroomEnabled ? (
              <>
                <a href="/classroom">
                  Giáo viên <Arrow />
                  <span>Đăng nhập bằng Google để tạo phòng và lấy mã mời.</span>
                </a>
                <a href="/join">
                  Học sinh <Arrow />
                  <span>
                    Nhập mã mời của giáo viên hoặc quét mã QR trên bảng.
                  </span>
                </a>
              </>
            ) : (
              <p>
                Giáo viên và học sinh cần dùng phiên bản có bật lớp học để tạo
                phòng và nhập mã mời.
              </p>
            )}
          </div>
        </section>
        <section className="faq-section site-frame" id="hoi-dap">
          <div className="faq-heading">
            <h2>Câu hỏi thường gặp</h2>
            <a className="text-link" href="/help">
              Hướng dẫn sử dụng <Arrow />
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
          </div>
        </section>
        <section className="closing-section">
          <div className="site-frame closing-inner">
            <h2>Viết trang đầu tiên</h2>
            <EditorAction available={editorAvailable} label="Thử Noteboard" />
          </div>
        </section>
      </main>
    </SiteLayout>
  );
}
