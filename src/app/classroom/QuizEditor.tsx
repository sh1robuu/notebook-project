import { useEffect, useId, useRef, useState } from "react";
import {
  newQuizDefinition,
  newQuizQuestion,
  readQuizDefinition,
  validateQuizForPublication,
} from "../../modules/quiz/model.ts";
import type {
  QuizDefinition,
  QuizQuestion,
  QuizQuestionType,
  QuizAnswerKey,
} from "../../modules/quiz/types.ts";
import { QuizContentView, QuizText } from "./QuizContent.tsx";
import "./quiz-editor.css";

const questionTypes: [QuizQuestionType, string][] = [
  ["single", "Một đáp án"],
  ["multiple", "Nhiều đáp án"],
  ["boolean", "Đúng / Sai"],
  ["boolean-group", "Đúng / Sai nhiều ý"],
  ["text", "Trả lời ngắn"],
  ["numeric", "Trả lời bằng số"],
  ["essay", "Tự luận"],
];
export default function QuizEditor({
  initial,
  onSave,
  onClose,
}: {
  initial?: QuizDefinition;
  onSave: (definition: QuizDefinition) => Promise<void>;
  onClose: () => void;
}) {
  const [definition, setDefinition] = useState(() =>
    structuredClone(initial ?? newQuizDefinition()),
  );
  const [selected, setSelected] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [dirty, setDirty] = useState(false),
    [closing, setClosing] = useState(false),
    [preview, setPreview] = useState(false),
    [importing, setImporting] = useState(false),
    [candidate, setCandidate] = useState<QuizDefinition>();
  const input = useRef<HTMLInputElement>(null),
    job = useRef<AbortController | null>(null),
    prefix = useId();
  useEffect(() => () => job.current?.abort(), []);
  const question = definition.questions[selected];
  function change(update: Partial<QuizDefinition>) {
    setDefinition((current) => ({
      ...current,
      ...update,
      reviewState: "NEEDS_REVIEW",
      importReviewed: false,
    }));
    setDirty(true);
    setStatus("");
    setError("");
  }
  function updateQuestion(update: Partial<QuizQuestion>, review = false) {
    change({
      questions: definition.questions.map((q, index) =>
        index === selected
          ? {
              ...q,
              ...update,
              reviewed: review ? (update.reviewed ?? q.reviewed) : false,
            }
          : q,
      ),
    });
  }
  function key(update: QuizAnswerKey | null) {
    updateQuestion({ key: update });
  }
  function move(delta: number) {
    const list = [...definition.questions],
      next = selected + delta;
    if (next < 0 || next >= list.length) return;
    [list[selected], list[next]] = [list[next], list[selected]];
    change({ questions: list });
    setSelected(next);
  }
  async function save(ready: boolean) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const next = readQuizDefinition({
        ...definition,
        reviewState: ready ? "READY" : "NEEDS_REVIEW",
      });
      if (ready) validateQuizForPublication(next);
      await onSave(next);
      setDefinition(next);
      setDirty(false);
      setStatus(ready ? "Đã lưu bộ câu hỏi sẵn sàng." : "Đã lưu bản nháp.");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Chưa lưu được bộ câu hỏi.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function importFile(file?: File) {
    if (!file) return;
    job.current?.abort();
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setImporting(true);
    setError("");
    setCandidate(undefined);
    try {
      const { inspectQuizDocx } =
        await import("../../modules/quiz/docx-import.ts");
      controller.signal.throwIfAborted();
      const result = await inspectQuizDocx(file, controller.signal, setStatus);
      controller.signal.throwIfAborted();
      setCandidate(result);
      setStatus("Đã đọc tệp. Xem cảnh báo trước khi dùng bản nhập.");
    } catch (error) {
      if (!controller.signal.aborted)
        setError(
          error instanceof Error ? error.message : "Chưa đọc được tệp Word.",
        );
    } finally {
      if (job.current === controller) {
        setBusy(false);
        setImporting(false);
        job.current = null;
      }
    }
  }
  const selectedKey = question?.key;
  const diagnostics =
    definition.diagnostics?.filter(
      (d) => !d.questionId || d.questionId === question?.id,
    ) ?? [];
  return (
    <section className="quiz-editor" aria-label="Soạn bộ câu hỏi">
      <header className="quiz-editor-header">
        <h3>Soạn bộ câu hỏi</h3>
        <button
          type="button"
          disabled={busy}
          onClick={() => (dirty ? setClosing(true) : onClose())}
        >
          Đóng trình soạn
        </button>
      </header>
      {importing ? (
        <button
          type="button"
          onClick={() => {
            job.current?.abort();
            job.current = null;
            setImporting(false);
            setBusy(false);
            setStatus("Đã hủy nhập. Nội dung đang soạn được giữ nguyên.");
          }}
        >
          Hủy nhập Word
        </button>
      ) : null}
      <fieldset disabled={busy} className="quiz-editor-main-fields">
        <legend className="sr-only">Thông tin bộ câu hỏi</legend>
        <label>
          Tên bộ câu hỏi
          <input
            value={definition.title}
            maxLength={160}
            onChange={(event) => change({ title: event.target.value })}
          />
        </label>
        <label>
          Hướng dẫn
          <textarea
            value={definition.instructions}
            maxLength={6000}
            rows={2}
            onChange={(event) => change({ instructions: event.target.value })}
          />
        </label>
        <div className="quiz-editor-actions">
          <button type="button" onClick={() => input.current?.click()}>
            Nhập Word
          </button>
          <input
            ref={input}
            type="file"
            accept=".docx"
            aria-label="Tệp câu hỏi Word"
            hidden
            onChange={(event) => {
              void importFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => {
              change({
                questions: [...definition.questions, newQuizQuestion()],
              });
              setSelected(definition.questions.length);
            }}
          >
            Thêm câu hỏi
          </button>
        </div>
      </fieldset>
      {candidate ? (
        <section
          className="quiz-import-candidate"
          aria-label="Rà soát bản nhập"
        >
          <h4>{candidate.title}</h4>
          <p>
            {candidate.questions.length} câu hỏi ·{" "}
            {candidate.diagnostics?.length ?? 0} cảnh báo. Mọi câu hỏi đều cần
            xác nhận.
          </p>
          <p>
            Bản nhập sẽ thay nội dung đang soạn; bản đã lưu trên máy chủ vẫn giữ
            nguyên cho đến khi bạn lưu.
          </p>
          <ul>
            {candidate.diagnostics?.slice(0, 15).map((d, index) => (
              <li key={index}>{d.message}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              setDefinition(candidate);
              setCandidate(undefined);
              setSelected(0);
              setDirty(true);
              setStatus(
                "Kiểm tra từng câu hỏi và đáp án trước khi xác nhận sẵn sàng.",
              );
            }}
          >
            Dùng bản nhập để rà soát
          </button>
          <button type="button" onClick={() => setCandidate(undefined)}>
            Bỏ bản nhập
          </button>
        </section>
      ) : null}
      <div className="quiz-editor-workspace">
        <nav aria-label="Danh sách câu hỏi">
          <ol>
            {definition.questions.map((q, index) => (
              <li key={q.id}>
                <button
                  type="button"
                  aria-current={selected === index ? "true" : undefined}
                  onClick={() => setSelected(index)}
                >
                  Câu {index + 1}
                  <span>{q.reviewed ? "Đã kiểm tra" : "Cần kiểm tra"}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        {question ? (
          <div className="quiz-question-editor">
            <fieldset disabled={busy}>
              <legend>Câu {selected + 1}</legend>
              <div className="quiz-editor-row">
                <label>
                  Loại câu
                  <select
                    value={question.type}
                    onChange={(event) => {
                      const type = event.target.value as QuizQuestionType;
                      const fresh = newQuizQuestion(type);
                      updateQuestion({
                        type,
                        options: fresh.options,
                        subitems: fresh.subitems,
                        key: null,
                      });
                    }}
                  >
                    {questionTypes.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Điểm
                  <input
                    type="number"
                    min="0.01"
                    max="1000"
                    step="0.01"
                    value={question.points}
                    onChange={(event) =>
                      updateQuestion({ points: Number(event.target.value) })
                    }
                  />
                </label>
              </div>
              <label>
                Nội dung câu hỏi
                <textarea
                  rows={4}
                  maxLength={12000}
                  value={question.content.text}
                  onChange={(event) =>
                    updateQuestion({
                      content: {
                        ...question.content,
                        text: event.target.value,
                      },
                    })
                  }
                />
              </label>
              <small>
                Dùng $...$ cho công thức LaTeX. Ảnh và bảng từ Word xuất hiện
                trong bản xem trước.
              </small>
              {question.type === "single" || question.type === "multiple" ? (
                <fieldset className="quiz-options-editor">
                  <legend>Phương án và đáp án</legend>
                  {question.options.map((option, index) => (
                    <div className="quiz-option-editor" key={option.id}>
                      <label>
                        <input
                          type={
                            question.type === "single" ? "radio" : "checkbox"
                          }
                          name={prefix + "-correct-option"}
                          aria-label={
                            "Đáp án " + String.fromCharCode(65 + index)
                          }
                          checked={
                            selectedKey?.kind === "choices" &&
                            selectedKey.optionIds.includes(option.id)
                          }
                          onChange={(event) => {
                            const previous =
                              selectedKey?.kind === "choices"
                                ? selectedKey.optionIds
                                : [];
                            key({
                              kind: "choices",
                              optionIds:
                                question.type === "single"
                                  ? [option.id]
                                  : event.target.checked
                                    ? [...previous, option.id]
                                    : previous.filter((id) => id !== option.id),
                            });
                          }}
                        />
                        {String.fromCharCode(65 + index)}
                      </label>
                      <input
                        aria-label={
                          "Phương án " + String.fromCharCode(65 + index)
                        }
                        maxLength={3000}
                        value={option.text}
                        onChange={(event) =>
                          updateQuestion({
                            options: question.options.map((item) =>
                              item.id === option.id
                                ? { ...item, text: event.target.value }
                                : item,
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        aria-label={
                          "Xóa phương án " + String.fromCharCode(65 + index)
                        }
                        disabled={question.options.length <= 2}
                        onClick={() =>
                          updateQuestion({
                            options: question.options.filter(
                              (item) => item.id !== option.id,
                            ),
                            key: null,
                          })
                        }
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={question.options.length >= 8}
                    onClick={() =>
                      updateQuestion({
                        options: [
                          ...question.options,
                          { id: crypto.randomUUID(), text: "" },
                        ],
                      })
                    }
                  >
                    Thêm phương án
                  </button>
                  <p>
                    {question.type === "multiple"
                      ? "Chỉ được điểm khi chọn đúng toàn bộ đáp án; không có điểm từng phần."
                      : "Chọn một phương án làm đáp án."}
                  </p>
                </fieldset>
              ) : null}
              {question.type === "boolean" ? (
                <label>
                  Đáp án đúng/sai
                  <select
                    value={
                      selectedKey?.kind === "boolean"
                        ? String(selectedKey.value)
                        : ""
                    }
                    onChange={(event) =>
                      key(
                        event.target.value
                          ? {
                              kind: "boolean",
                              value: event.target.value === "true",
                            }
                          : null,
                      )
                    }
                  >
                    <option value="">Chưa xác định</option>
                    <option value="true">Đúng</option>
                    <option value="false">Sai</option>
                  </select>
                </label>
              ) : null}
              {question.type === "boolean-group" ? (
                <fieldset>
                  <legend>Các ý đúng/sai</legend>
                  {question.subitems.map((item, index) => (
                    <div className="quiz-subitem-editor" key={item.id}>
                      <label>
                        Ý {String.fromCharCode(97 + index)}
                        <textarea
                          value={item.text}
                          maxLength={3000}
                          rows={2}
                          onChange={(event) =>
                            updateQuestion({
                              subitems: question.subitems.map((sub) =>
                                sub.id === item.id
                                  ? { ...sub, text: event.target.value }
                                  : sub,
                              ),
                            })
                          }
                        />
                      </label>
                      <label>
                        Đáp án ý {String.fromCharCode(97 + index)}
                        <select
                          value={
                            selectedKey?.kind === "boolean-group" &&
                            typeof selectedKey.values[item.id] === "boolean"
                              ? String(selectedKey.values[item.id])
                              : ""
                          }
                          onChange={(event) => {
                            const values =
                              selectedKey?.kind === "boolean-group"
                                ? { ...selectedKey.values }
                                : {};
                            if (event.target.value)
                              values[item.id] = event.target.value === "true";
                            else delete values[item.id];
                            key({ kind: "boolean-group", values });
                          }}
                        >
                          <option value="">Chưa xác định</option>
                          <option value="true">Đúng</option>
                          <option value="false">Sai</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        disabled={question.subitems.length <= 2}
                        onClick={() =>
                          updateQuestion({
                            subitems: question.subitems.filter(
                              (sub) => sub.id !== item.id,
                            ),
                            key: null,
                          })
                        }
                      >
                        Xóa ý {String.fromCharCode(97 + index)}
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    disabled={question.subitems.length >= 12}
                    onClick={() =>
                      updateQuestion({
                        subitems: [
                          ...question.subitems,
                          { id: crypto.randomUUID(), text: "" },
                        ],
                        key: null,
                      })
                    }
                  >
                    Thêm ý
                  </button>
                  <p>Chấm cả câu khi mọi ý đều đúng; không chia điểm từng ý.</p>
                </fieldset>
              ) : null}
              {question.type === "text" ? (
                <>
                  <label>
                    Đáp án chấp nhận (mỗi dòng một cách viết)
                    <textarea
                      value={
                        selectedKey?.kind === "text"
                          ? selectedKey.accepted.join("\n")
                          : ""
                      }
                      maxLength={12000}
                      rows={3}
                      onChange={(event) =>
                        key({
                          kind: "text",
                          accepted: event.target.value.split("\n"),
                          caseSensitive:
                            selectedKey?.kind === "text"
                              ? selectedKey.caseSensitive
                              : false,
                        })
                      }
                    />
                  </label>
                  <label className="quiz-check">
                    <input
                      type="checkbox"
                      checked={
                        selectedKey?.kind === "text" &&
                        selectedKey.caseSensitive
                      }
                      onChange={(event) =>
                        key({
                          kind: "text",
                          accepted:
                            selectedKey?.kind === "text"
                              ? selectedKey.accepted
                              : [],
                          caseSensitive: event.target.checked,
                        })
                      }
                    />
                    Phân biệt chữ hoa và chữ thường
                  </label>
                  <small>
                    So khớp văn bản đã chuẩn hóa Unicode và bỏ khoảng trắng
                    đầu/cuối; không suy luận tương đương đại số.
                  </small>
                </>
              ) : null}
              {question.type === "numeric" ? (
                <div className="quiz-editor-row">
                  <label>
                    Đáp án số
                    <input
                      inputMode="decimal"
                      value={
                        selectedKey?.kind === "numeric" ? selectedKey.value : ""
                      }
                      maxLength={64}
                      onChange={(event) =>
                        key({
                          kind: "numeric",
                          value: event.target.value,
                          tolerance:
                            selectedKey?.kind === "numeric"
                              ? selectedKey.tolerance
                              : "0",
                        })
                      }
                    />
                  </label>
                  <label>
                    Sai số tuyệt đối
                    <input
                      inputMode="decimal"
                      value={
                        selectedKey?.kind === "numeric"
                          ? selectedKey.tolerance
                          : "0"
                      }
                      maxLength={64}
                      onChange={(event) =>
                        key({
                          kind: "numeric",
                          value:
                            selectedKey?.kind === "numeric"
                              ? selectedKey.value
                              : "",
                          tolerance: event.target.value,
                        })
                      }
                    />
                  </label>
                  <small>
                    Dấu phẩy và dấu chấm đều là dấu thập phân. Không dùng ký
                    hiệu hàng nghìn hoặc biểu thức.
                  </small>
                </div>
              ) : null}
              {question.type === "essay" ? (
                <p>
                  Câu tự luận để giáo viên chấm sau; hệ thống không tự cho điểm.
                </p>
              ) : null}
              <label>
                Giải thích dành cho giáo viên
                <textarea
                  value={question.explanation}
                  maxLength={12000}
                  rows={2}
                  onChange={(event) =>
                    updateQuestion({ explanation: event.target.value })
                  }
                />
              </label>
              <label className="quiz-check">
                <input
                  type="checkbox"
                  checked={question.reviewed}
                  onChange={(event) =>
                    updateQuestion({ reviewed: event.target.checked }, true)
                  }
                />
                Đã kiểm tra nội dung và đáp án
              </label>
            </fieldset>
            <div className="quiz-editor-actions">
              <button
                type="button"
                disabled={busy || selected === 0}
                onClick={() => move(-1)}
              >
                Đưa câu lên
              </button>
              <button
                type="button"
                disabled={busy || selected === definition.questions.length - 1}
                onClick={() => move(1)}
              >
                Đưa câu xuống
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  change({
                    questions: definition.questions.filter(
                      (q) => q.id !== question.id,
                    ),
                  });
                  setSelected(Math.max(0, selected - 1));
                }}
              >
                Xóa câu này
              </button>
              <button
                type="button"
                aria-expanded={preview}
                onClick={() => setPreview((current) => !current)}
              >
                Xem trước câu hỏi
              </button>
            </div>
            {preview ? (
              <section aria-label="Xem trước câu hỏi">
                <QuizContentView content={question.content} />
                {question.options.length ? (
                  <ol type="A">
                    {question.options.map((option) => (
                      <li key={option.id}>
                        <QuizText text={option.text} />
                      </li>
                    ))}
                  </ol>
                ) : null}
                {question.subitems.map((item) => (
                  <p key={item.id}>
                    <QuizText text={item.text} />
                  </p>
                ))}
              </section>
            ) : null}
            <details>
              <summary>Nguồn và cảnh báo</summary>
              {question.provenance ? (
                <p>
                  {question.provenance.part} · {question.provenance.path}
                </p>
              ) : (
                <p>Câu hỏi được soạn trực tiếp.</p>
              )}
              <ul>
                {diagnostics.map((d, index) => (
                  <li key={index}>{d.message}</li>
                ))}
              </ul>
              {question.provenance?.sourceText ? (
                <pre>{question.provenance.sourceText}</pre>
              ) : null}
            </details>
          </div>
        ) : (
          <p>Chưa có câu hỏi. Chọn “Thêm câu hỏi” để bắt đầu.</p>
        )}
      </div>
      {definition.source || definition.diagnostics?.length ? (
        <section className="quiz-import-review" aria-label="Đối chiếu bản nhập">
          <h4>Đối chiếu bản nhập</h4>
          <p>
            Ảnh thiếu, công thức chưa hỗ trợ và cấu trúc chưa rõ không được tự
            khôi phục. Sửa câu hỏi bằng bản gốc, hoặc chấp nhận bỏ phần đó trước
            khi xác nhận.
          </p>
          <details>
            <summary>Xem tất cả cảnh báo và nguồn</summary>
            <ul>
              {definition.diagnostics?.map((diagnostic, index) => (
                <li key={index}>{diagnostic.message}</li>
              ))}
            </ul>
            {definition.source ? <pre>{definition.source.text}</pre> : null}
          </details>
          <label className="quiz-check">
            <input
              type="checkbox"
              checked={definition.importReviewed === true}
              onChange={(event) => {
                setDefinition((current) => ({
                  ...current,
                  importReviewed: event.target.checked,
                  reviewState: "NEEDS_REVIEW",
                }));
                setDirty(true);
                setError("");
              }}
            />
            Đã đối chiếu bản gốc và xử lý hoặc chấp nhận các phần chưa nhập được
          </label>
        </section>
      ) : null}
      <footer className="quiz-editor-footer">
        <span>
          {definition.questions.filter((q) => q.reviewed).length}/
          {definition.questions.length} câu đã kiểm tra
        </span>
        <button
          type="button"
          disabled={busy || !!candidate}
          onClick={() => void save(false)}
        >
          Lưu bản nháp
        </button>
        <button
          type="button"
          className="classroom-primary"
          disabled={busy || !!candidate}
          onClick={() => void save(true)}
        >
          Xác nhận sẵn sàng
        </button>
      </footer>
      {status ? <p role="status">{status}</p> : null}
      {error ? (
        <p role="alert" className="quiz-editor-error">
          {error}
        </p>
      ) : null}
      {closing ? (
        <div className="quiz-close-confirm" role="alert">
          <p>Thay đổi đang soạn chưa được lưu.</p>
          <button type="button" onClick={() => setClosing(false)}>
            Tiếp tục soạn
          </button>
          <button type="button" onClick={onClose}>
            Bỏ thay đổi và đóng
          </button>
        </div>
      ) : null}
    </section>
  );
}
export { QuizEditor };
