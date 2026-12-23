const shapes: Record<string, string> = {
  periodic:
    "M3 3h6v7H3zM23 3h6v7h-6zM3 10h26v15H3zM9 10v15m7-15v15m7-15v15M3 17h26M9 29h20",
  "cell-atlas":
    "M3 13Q5 2 18 3T29 17Q28 29 15 29T3 13M9 15a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M20 8l4 3M12 24l5 1M24 18l-2 4",
  motion: "M3 26h26M4 21Q14 -10 28 24M22 22l6 2 1-6",
  incline: "M3 26h26V9zM12 15l-4-6 8-5 4 6z",
  spring: "M8 3h16M16 3v3l-6 2 12 3-12 3 12 3-6 2v3M12 22h8v7h-8z",
  pendulum:
    "M8 4h16M15 4l8 16M5 20q4 8 13 8M5 25v-5l5 1M27 23a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  traveling: "M2 16C6 0 11 0 16 16S26 32 30 16M19 6h10l-3-3M29 6l-3 3",
  standing: "M3 6v20M29 6v20M3 16q6.5-17 13 0t13 0M3 16q6.5 17 13 0t13 0",
  gas: "M6 6v21h20V6M4 10h24M16 10V3M12 3h8M11 15v1m10 4v1m-10 1v.5m5-4v.5m6-4v.5",
  refraction: "M2 15h28M4 4l12 11L28 4M16 15l6 14m-5-3 5 3 2-6M10 15h6V9",
  lens: "M16 2q-11 14 0 28 11-14 0-28M2 8h14l14 14M2 22h14L30 8M2 15h28",
  electric:
    "M16 3v6m0 14v6M3 16h6m14 0h6M6 6l5 5m10 10 5 5M6 26l5-5M21 11l5-5M13 16h6m-3-3v6M13 6l3-3 3 3M6 13l-3 3 3 3M13 26l3 3 3-3m7-13 3 3-3 3",
  magnetic: "M5 5v12a11 11 0 0 0 22 0V5h-7v12a4 4 0 0 1-8 0V5zM5 11h7m15 0h-7",
  hand: "M10 28l-6-9c-2-4 1-6 4-3l3 3V5a2 2 0 0 1 4 0v8V3a2 2 0 0 1 4 0v10V5a2 2 0 0 1 4 0v9V9a2 2 0 0 1 4 0v10q0 5-4 9z",
  circuit:
    "M13 24H4V10h6m12 0h6v14h-9m-6-5v10m6-8v6M22 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M12 6l8 8M12 14l8-8",
  apparatus:
    "M11 3h10m-8 0v9L4 26q-1 3 2 3h20q3 0 2-3l-9-14V3M9 19q3-2 7 0t7 0",
  constants: "M4 6h24M11 6l-1 13q0 6-5 6M21 6v15q0 7 6 4",
  math: "M3 19h26M11 3v26M4 7q10 38 24-3",
};
export function CatalogIcon({ id }: { id: string }) {
  return (
    <svg
      className="sc-icon"
      viewBox="0 0 32 32"
      width="46"
      height="46"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[id] ?? shapes.apparatus} />
    </svg>
  );
}
