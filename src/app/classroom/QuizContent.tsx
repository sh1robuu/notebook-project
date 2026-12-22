import { Fragment, useMemo } from "react";
import { renderEquation } from "../../modules/math/render.ts";
import type { QuizContent } from "../../modules/quiz/types.ts";
import "katex/dist/katex.min.css";

/** Authored text stays React text. Only the constrained KaTeX renderer generates markup. */
export function QuizText({ text }: { text: string }) {
  const pieces = useMemo(() => {
    const parts: {
      text?: string;
      math?: string;
      html?: string;
      error?: string;
    }[] = [];
    let offset = 0;
    for (const match of text.matchAll(/\$([^$\n]{1,4000})\$/g)) {
      if (match.index! > offset)
        parts.push({ text: text.slice(offset, match.index) });
      const result = renderEquation(match[1]);
      parts.push({ math: match[1], html: result.html, error: result.error });
      offset = match.index! + match[0].length;
    }
    if (offset < text.length) parts.push({ text: text.slice(offset) });
    return parts;
  }, [text]);
  return (
    <>
      {pieces.map((piece, index) =>
        piece.text !== undefined ? (
          <Fragment key={index}>{piece.text}</Fragment>
        ) : piece.html ? (
          <span
            key={index}
            className="quiz-math"
            dangerouslySetInnerHTML={{ __html: piece.html }}
          />
        ) : (
          <span key={index} title="Công thức chưa hiển thị được">
            ${piece.math}$
          </span>
        ),
      )}
    </>
  );
}
export function QuizContentView({ content }: { content: QuizContent }) {
  return (
    <div className="quiz-content">
      <div className="quiz-content-text">
        <QuizText text={content.text} />
      </div>
      {content.images?.map((image) => (
        <img
          key={image.id}
          src={image.src}
          alt={image.alt || "Ảnh trong đề"}
          loading="lazy"
        />
      ))}
      {content.tables?.map((table, index) => (
        <div className="quiz-table-wrap" key={index}>
          <table>
            <tbody>
              {table.rows.map((row, ri) => (
                <tr key={ri}>
                  {row.map((cell, ci) => (
                    <td key={ci}>
                      <QuizText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
export default QuizContentView;
