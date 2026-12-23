import { mathText } from "../../modules/math/mathText.ts";
import { useEffect, useState } from "react";
import type { MathWorkerClient } from "../../modules/math/worker-client.ts";
import type { GraphFigure } from "../../modules/math/descriptor.ts";
import { graphCurves } from "../../modules/math/descriptor.ts";
import type { MathJobOutput } from "../../modules/math/worker-protocol.ts";
import type { MathResult, PlotViewport } from "../../modules/math/types.ts";

type Request = {
  sources: string[];
  viewport: PlotViewport;
  width: number;
  height: number;
};
export function useGraphPlots(
  worker: MathWorkerClient,
  job: Request | null,
  original?: GraphFigure,
) {
  type Result = MathResult<MathJobOutput["graph"][]>;
  const [done, setDone] = useState<{ job: Request; result: Result }>();
  useEffect(() => {
    if (!job) return;
    const controller = new AbortController();
    const { signal } = controller;
    const { sources, viewport, width, height } = job;
    const retained =
      original &&
      width === original.sampleSize.width &&
      height === original.sampleSize.height &&
      Object.entries(viewport).every(
        ([key, n]) => original.viewport[key as keyof PlotViewport] === n,
      )
        ? graphCurves(original)
        : [];
    // A worker accepts only one active job. Keep all results private until every curve is ready.
    async function draw(): Promise<Result> {
      const value: MathJobOutput["graph"][] = [];
      const warnings: string[] = [];
      for (const [i, source] of sources.entries()) {
        signal.throwIfAborted();
        const saved = retained.find((c) => c.expression.source === source);
        const prefix = sources.length === 1 ? "" : `Hàm ${"fghpqr"[i]} — `;
        let plot: MathJobOutput["graph"];
        if (saved) plot = { expression: saved.expression, data: saved.data };
        else {
          const result = await worker.run(
            { kind: "graph", source, viewport, width, height },
            signal,
          );
          if (result.status !== "supported")
            return { ...result, message: prefix + result.message };
          plot = result.value;
        }
        value.push(plot);
        warnings.push(
          ...plot.data.warnings.map((message) => prefix + mathText(message)),
        );
      }
      return { status: "supported", value, warnings };
    }
    const timer = window.setTimeout(() => {
      void draw()
        .then((result) => {
          if (!signal.aborted) setDone({ job, result });
        })
        .catch(() => {
          if (!signal.aborted)
            setDone({
              job,
              result: {
                status: "inconclusive",
                message: "Không tính được đồ thị.",
              },
            });
        });
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [worker, job, original]);
  return done?.job === job ? done.result : undefined;
}
