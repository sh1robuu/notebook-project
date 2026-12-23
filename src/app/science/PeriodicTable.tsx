import { useRef, useState, type KeyboardEvent } from "react";
import {
  elements,
  elementTitle,
  insertElementText,
  locationText,
  searchElements,
  type ChemicalElement,
} from "../../modules/science/elements.ts";
import "./periodic-table.css";

export function PeriodicTable({
  onInsert,
}: {
  onInsert: (text: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, select] = useState(elements[0]);
  const cells = useRef(new Map<number, HTMLButtonElement>());
  const results = searchElements(query);
  const filtering = !!query.trim();
  function reveal(e: ChemicalElement, focus = false) {
    select(e);
    const button = cells.current.get(e.z);
    if (focus) button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function move(event: KeyboardEvent, e: ChemicalElement) {
    const { key } = event;
    if (
      ![
        "ArrowRight",
        "ArrowLeft",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(key)
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    const horizontal = elements.filter((x) => x.row === e.row);
    const vertical = elements
      .filter((x) => x.column === e.column)
      .sort((a, b) => a.row - b.row);
    const next =
      key === "Home"
        ? horizontal[0]
        : key === "End"
          ? horizontal.at(-1)
          : key === "ArrowLeft"
            ? horizontal[horizontal.indexOf(e) - 1]
            : key === "ArrowRight"
              ? horizontal[horizontal.indexOf(e) + 1]
              : vertical[vertical.indexOf(e) + (key === "ArrowUp" ? -1 : 1)];
    if (next) {
      setQuery("");
      reveal(next, true);
    }
  }
  return (
    <section className="nb-periodic" aria-label="Tra cứu nguyên tố">
      <div className="pt-search">
        <input
          type="search"
          aria-label="Tìm nguyên tố"
          placeholder="Số hiệu, kí hiệu hoặc tên nguyên tố"
          value={query}
          onChange={(event) => {
            const q = event.currentTarget.value;
            setQuery(q);
            const first = searchElements(q)[0];
            if (q.trim() && first) reveal(first);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.stopPropagation();
              if (results.length) reveal(selected, true);
            }
          }}
        />
        <span role="status">
          {!results.length ? "Không tìm thấy" : `${results.length} nguyên tố`}
        </span>
      </div>
      <div className="pt-scroll">
        <div
          className="pt-grid"
          role="group"
          aria-label="Nhóm theo cột, chu kì theo hàng. Dùng phím mũi tên để chọn."
        >
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ gridColumn: i + 2, gridRow: 1 }}>
              {i + 1}
            </span>
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} style={{ gridColumn: 1, gridRow: i + 2 }}>
              {i + 1}
            </span>
          ))}
          <div
            className="pt-key"
            style={{ gridColumn: "4 / 14", gridRow: "2 / 5" }}
          >
            {["s", "p", "d", "series"].map((b) => (
              <span key={b} data-block={b}>
                {b === "series" ? "Hai dãy tách dưới" : `Khối ${b}`}
              </span>
            ))}
          </div>
          {["57–71", "89–103"].map((range, i) => (
            <span
              key={range}
              className="pt-range"
              style={{ gridColumn: 4, gridRow: 7 + i }}
            >
              {range.replace("–", "–\u200b")}
            </span>
          ))}
          {["Lanthanoid", "Actinoid"].map((name, i) => (
            <span key={name} style={{ gridColumn: "1 / 4", gridRow: 10 + i }}>
              {name}
            </span>
          ))}
          {elements.map((e) => (
            <button
              key={e.z}
              type="button"
              className="pt-cell"
              data-block={e.block}
              data-muted={filtering && !results.includes(e)}
              style={{
                gridColumn: e.column + 1,
                gridRow: e.row + 1 + Number(!!e.series),
              }}
              ref={(node) => {
                if (node) cells.current.set(e.z, node);
                else cells.current.delete(e.z);
              }}
              title={elementTitle(e)}
              aria-label={`${e.z} ${e.symbol} ${elementTitle(e)}, ${locationText(e)}`}
              aria-pressed={selected === e}
              tabIndex={selected === e ? 0 : -1}
              onClick={() => {
                setQuery("");
                reveal(e);
              }}
              onKeyDown={(event) => move(event, e)}
            >
              <small>{e.z}</small>
              {e.symbol}
            </button>
          ))}
        </div>
      </div>
      <div className="pt-info">
        <div aria-live="polite">
          {results.length ? (
            <>
              <strong>
                {selected.symbol} · {elementTitle(selected)}
              </strong>
              <div>
                Z = {selected.z} · {locationText(selected)}
              </div>
              <div>
                {selected.weight
                  ? `Nguyên tử khối chuẩn ≈ ${selected.weight}`
                  : "Chưa có nguyên tử khối chuẩn"}
              </div>
            </>
          ) : (
            "Thử kí hiệu Fe, số 26 hoặc tên Sắt."
          )}
        </div>
        <button
          className="pt-insert"
          type="button"
          disabled={!results.length}
          onClick={() => onInsert(insertElementText(selected))}
        >
          Chèn vào bảng
        </button>
      </div>
    </section>
  );
}
