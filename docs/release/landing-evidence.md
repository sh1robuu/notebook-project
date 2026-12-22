# S13 public landing evidence

Local Vite on port 5362, Google Chrome via Playwright, 22 December 2026. Reproduce with `node tests/s13/landing.mjs http://127.0.0.1:5362/` against Vite. Chrome must be installed or set CHROME_CHANNEL. Screenshots are local under `.taste-skill/landing/landing-{width}.png` and excluded from this commit.

- Captured widths 1440, 1280, 1024, 768, 390 and 320. Document scroll width equaled viewport width in every capture. Inspected desktop and mobile screenshots. Adjusted desktop title wrapping and switched the first tab to a separate geometry lesson.
- Axe returned zero violations at 1440 and 390. The mobile menu closed on Escape, End selected the last tab, all six tab images decoded, eight FAQ items opened and the hero link loaded the editor title field. No uncaught browser errors during this run.
- The hero is an actual local editor capture of synthetic quadratic data. The graph was inserted with Function graph. Text and layout were seeded via the live editor API, then pen strokes were added with pointer input. The secondary tabs reuse existing synthetic application screenshots cropped to lesson content. No student identity or external AI session was used.
- This verifies the public page in development. Google login, a live classroom, AI providers, production flags, site deployment, offline reliability and the production build are outside this check. The page shows classroom links conditionally and describes the availability of grading and online services.
