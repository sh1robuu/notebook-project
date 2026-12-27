import { useState } from "react";
import type { PointerEvent } from "react";
import { TrialInk } from "./TrialInk.tsx";

// One square is half a centimetre. The base spans 16 squares.
const unit = 22;
const baseY = 323;
const limit = (n: number) => Math.min(5, Math.max(2, Math.round(n * 2) / 2));
export function LessonPreview() {
  const [height, setHeight] = useState(4);
  const [used, setUsed] = useState(false);
  const change = (value: number) => {
    setHeight(limit(value));
    setUsed(true);
  };
  const update = (event: PointerEvent<SVGGElement>) => {
    const matrix = event.currentTarget.ownerSVGElement?.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    change((baseY - point.y) / (unit * 2));
  };
  const y = baseY - height * unit * 2;
  const number = String(height).replace(".", ",");
  return (
    <div className="lesson-preview" data-testid="product-hero">
      <div className="example-sheet">
        <svg
          viewBox="0 0 616 462"
          className="lesson-drawing"
          aria-label="Diện tích tam giác có đáy dài 8 cm"
          role="group"
        >
          <defs>
            <pattern
              id="squares"
              width="22"
              height="22"
              patternUnits="userSpaceOnUse"
              y="15"
            >
              <path
                d="M0 22V0H22"
                fill="none"
                stroke="#d7e5ec"
                strokeWidth="1.3"
              />
            </pattern>
          </defs>
          <g aria-hidden="true">
            <rect width="616" height="462" fill="url(#squares)" />
            <path d="M60 0v462" stroke="#faafb0" strokeWidth="1.5" />
            <path
              d="m98 62 q135 -6 252 -1"
              stroke="#ffdf69"
              opacity=".8"
              strokeWidth="19"
              className="paper-highlight"
            />
            <text x="103" y="62" fontSize="35">
              Diện tích tam giác
            </text>
            <g fill="#313344" fontSize="26">
              <path
                d={`M132 323 L286 ${y} L484 323Z`}
                fill="#9ddfcf"
                fillOpacity=".64"
                stroke="#107665"
                strokeWidth="3.8"
                strokeLinejoin="round"
                className="triangle-line"
              />
              <path
                d={`M286 ${y}V323`}
                stroke="#c52738"
                strokeWidth="3"
                strokeDasharray="7 6"
              />
              <path
                d="M286 307h16v16"
                fill="none"
                stroke="#c52738"
                strokeWidth="2"
              />
              <text x="115" y="347">
                B
              </text>
              <text x="490" y="347">
                C
              </text>
              <text x="253" y={y - 7}>
                A
              </text>
              <text x="303" y={(y + baseY) / 2 + 17} fill="#ac2034">
                {number} cm
              </text>
              <text x="284" y="355">
                8 cm
              </text>
            </g>
            <g fontSize="33">
              <text x="119" y="415">
                S = 8 × {number} ÷ 2 =
              </text>
              <text
                x="361"
                y="415"
                key={height}
                className="answer"
                fill="#c52738"
              >
                {4 * height} cm²
              </text>
              <path
                d="M351 427q61 -8 111 -3"
                stroke="#d5323f"
                strokeWidth="3"
                fill="none"
                strokeLinecap="round"
              />
            </g>
            <g className="drag-note" transform={`translate(319 ${y})`}>
              <path
                d="M68 -12Q42 12 -5 0l12 12m-12-12 15-6"
                fill="none"
                stroke="#7651a2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="3"
              />
              <text
                x="76"
                y="-7"
                fontSize="27"
                transform="rotate(-5)"
                fill="#7651a2"
              >
                Kéo điểm A
              </text>
            </g>
          </g>
          <g
            className="height-control"
            role="slider"
            tabIndex={0}
            aria-label="Chiều cao tam giác"
            aria-valuenow={height}
            aria-valuemin={2}
            aria-valuemax={5}
            aria-valuetext={number + " cm, diện tích " + 4 * height + " cm²"}
            aria-orientation="vertical"
            transform={`translate(286 ${y})`}
            onKeyDown={(e) => {
              const step = (
                {
                  ArrowUp: 0.5,
                  ArrowRight: 0.5,
                  ArrowDown: -0.5,
                  ArrowLeft: -0.5,
                  Home: -6,
                  End: 6,
                } as Record<string, number>
              )[e.key];
              if (step) {
                e.preventDefault();
                change(height + step);
              }
            }}
            onPointerDown={(e) => {
              if (e.isPrimary && e.button === 0) {
                e.currentTarget.setPointerCapture(e.pointerId);
                e.currentTarget.focus();
              }
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) update(e);
            }}
          >
            <circle r="37" fill="transparent" />
            <circle
              r="17"
              className={used ? "" : "pulse"}
              fill="#c52738"
              opacity=".17"
            />
            <circle r="10" stroke="#fff" strokeWidth="3" fill="#c52738" />
          </g>
        </svg>
        <TrialInk />
      </div>
      <svg
        viewBox="0 0 90 72"
        aria-hidden="true"
        className="sketch-rays"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      >
        <path d="M12 42 22 10M34 50 64 18M45 64 82 54" />
      </svg>
      <svg viewBox="0 0 54 340" className="pencil" aria-hidden="true">
        <defs>
          <linearGradient id="barrel">
            <stop stopColor="#991525" />
            <stop offset=".25" stopColor="#ef4548" />
            <stop offset=".48" stopColor="#ff7170" />
            <stop offset=".6" stopColor="#ef4444" />
            <stop offset="1" stopColor="#ab1326" />
          </linearGradient>
          <linearGradient id="cap">
            <stop stopColor="#887d74" />
            <stop offset=".35" stopColor="#fff9ee" />
            <stop offset=".7" stopColor="#bdb7ae" />
            <stop offset="1" stopColor="#716962" />
          </linearGradient>
        </defs>
        <path d="M9 283V17Q9 6 20 6h14q11 0 11 11v266" fill="url(#barrel)" />
        <rect x="8" y="30" width="38" height="33" fill="url(#cap)" rx="3" />
        <path
          d="M9 36h36M9 40h36M9 54h36M9 58h36"
          stroke="#5a534d"
          opacity=".52"
        />
        <path d="M9 283q4-10 11-3 6-12 13 0 6-8 12 3L27 337Z" fill="#f8cf96" />
        <path d="M33 280q6-8 12 3L27 337Z" fill="#bb7c50" />
        <path d="M22 322q5-4 10 0l-5 15z" fill="#443036" />
      </svg>
    </div>
  );
}
