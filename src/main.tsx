import { installGlass } from "./glass.ts";
import { createRoot, hydrateRoot } from "react-dom/client";
import { SiteRouter } from "./site/SiteRouter.tsx";
import { isPublicPath } from "./site/content.ts";
import "./theme.css";
import "./site/site.css";
import "./site/landing.css";
import "./site/lesson-sections.css";
const root = document.getElementById("root")!;
const path = location.pathname.replace(/\/$/, "") || "/";
if (isPublicPath(path) && root.dataset.prerenderPath === path)
  hydrateRoot(root, <SiteRouter />);
else createRoot(root).render(<SiteRouter />);

installGlass();
