import baseline from "./vercel-base.json" with { type: "json" };

const productionClassroomApi = "https://noteboard-29bo.onrender.com";

export function classroomVercelConfig(env: NodeJS.ProcessEnv) {
  const production = env.VERCEL_ENV === "production";
  // Build the explicit review branch's pages. This grants no backend access:
  // cookies, classroom origin checks and the server S11 gate stay authoritative.
  const review =
    env.VERCEL_ENV === "preview" &&
    env.VERCEL_GIT_COMMIT_REF === "codex/s11-live-quiz";
  const enabled =
    env.VITE_CLASSROOM_ENABLED ?? (production || review ? "true" : "false");
  const participationEnabled =
    env.VITE_S10_ENABLED ?? (production || review ? "true" : "false");
  const quizEnabled = env.VITE_S11_ENABLED ?? (review ? "true" : "false");
  const s12Enabled=env.VITE_S12_ENABLED??"false";
  if (!["true", "false"].includes(enabled))
    throw new Error("VITE_CLASSROOM_ENABLED must be true or false.");
  if (!["true", "false"].includes(participationEnabled))
    throw new Error("VITE_S10_ENABLED must be true or false.");
  if (!["true", "false"].includes(quizEnabled))
    throw new Error("VITE_S11_ENABLED must be true or false.");
  if(!["true","false"].includes(s12Enabled))throw new Error("VITE_S12_ENABLED must be true or false.");
  if(s12Enabled==="true"&&quizEnabled!=="true")throw new Error("S12 requires S11 activation.");
  if (
    quizEnabled === "true" &&
    (enabled !== "true" || participationEnabled !== "true")
  )
    throw new Error("S11 requires classroom and S10 activation.");
  if (enabled === "false") return baseline;
  const participation = participationEnabled === "true";

  const origin =
    env.CLASSROOM_API_ORIGIN ??
    (production || review ? productionClassroomApi : undefined);
  let url: URL;
  try {
    url = new URL(origin ?? "");
  } catch {
    throw new Error(
      "CLASSROOM_API_ORIGIN must be the actual Render HTTPS origin.",
    );
  }
  if (
    url.protocol !== "https:" ||
    url.origin !== origin ||
    url.username ||
    url.password ||
    !url.hostname.endsWith(".onrender.com")
  )
    throw new Error(
      "CLASSROOM_API_ORIGIN must be the canonical Render HTTPS origin without a path.",
    );

  const privateHeaders = [
    { key: "Cache-Control", value: "private, no-store" },
    { key: "CDN-Cache-Control", value: "no-store" },
    { key: "Vercel-CDN-Cache-Control", value: "no-store" },
    { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  ];
  return {
    ...baseline,
    buildCommand: `VITE_CLASSROOM_ENABLED=true VITE_S10_ENABLED=${participationEnabled} VITE_S11_ENABLED=${quizEnabled}${s12Enabled==="true"?" VITE_S12_ENABLED=true":""} npm run build`,
    rewrites: [
      {
        source: "/api/classroom/:path*",
        destination: origin + "/api/classroom/:path*",
      },
      { source: "/join", destination: "/classroom" },
      ...(participation
        ? [{ source: "/capture", destination: "/classroom" }]
        : []),
      ...baseline.rewrites,
    ],
    headers: [
      ...baseline.headers,
      ...[
        "/classroom",
        "/join",
        ...(participation ? ["/capture"] : []),
        "/api/classroom/:path*",
      ].map((source) => ({ source, headers: privateHeaders })),
    ],
  };
}
