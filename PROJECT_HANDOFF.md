# PROJECT HANDOFF — QUẨY TẾT TUỔI THƠ 2027

## Project Overview
- **Event:** Quẩy Tết Tuổi Thơ 2027 (Vietnamese Tết Đinh Mùi festival landing site)
- **Game:** Lửa Nước Đại Náo Năm Dê (1-player chosen-element HTML5 Canvas puzzle platformer across 5 stages + Google Teachable Machine Pose/Image Webcam AI + Character Studio with 4-direction per-accessory X/Y adjustment)
- **Single-Element Rule:** Selecting Fire in `studio.html` spawns only Fire in `lua-nuoc-ai.html` (no Water); selecting Water spawns only Water (no Fire). Persisted via `tet-puzzle-active-element`.

## Repository Information
- **Remote:** `https://github.com/anhquan06122008-jpg/quay-tet-tuoi-tho-2027.git`
- **Branch:** `main`
- **Baseline Commit Before Transformation:** `513f677`

## Completed Tasks
- Phase 0: Full repository, git, Canva (`DAHb1ix047s`), and test audit.
- Phase 1: Vietnamese Tết 2027 brand identity, color tokens, SVG logos (`css/emblem.svg`, `assets/brand/logo-horizontal-*.svg`), and 1200×630 raster social preview (`assets/brand/og-cover.png`).
- Phase 2: Complete 7-section event website redesign (`index.html`, `css/event.css`, `js/event-home.js`) with live game progress sync, 4 confirmed festival stations, 5-world interactive map, gallery, tentative schedule, FAQ, share button, and mobile drawer nav.
- Phase 3: Game Lobby, Collection & Rewards modal (60 stars, 5 Ấn Khai Xuân, 16-char `HAPPY NEW YEAR 2027`, 20/40/60★ milestones), HUD upgrade, and Studio 4-direction keyboard/live-coordinate polish (`lua-nuoc-ai.html`, `css/puzzle.css`, `js/puzzle-game.js`, `js/tet-journey.js`, `studio.html`, `js/studio-integration.js`, `css/studio-theme.css`).
- Phase 4: Full SEO/GEO (`robots.txt`, `sitemap.xml`, JSON-LD `WebSite`/`VideoGame`/`FAQPage`, Open Graph PNG, Twitter Cards, canonical URLs).
- Phase 5 & 6: 11/11 Node automated test suites passing, HTTP server route/MIME verification (`serve.cjs`), independent cross-review across Design/SEO and Game/QA/Red Team, and all top findings fixed.

## Pending Tasks
- Fill in official event date, venue, organizer, and guest lineup once confirmed by the organizing team (marked clearly in `index.html#thong-tin`).
- Optional: Run manual multi-touch playthrough on physical iOS/Android phones.

## Modified & Created Files
- `index.html`, `css/event.css`, `css/emblem.svg`, `js/event-home.js`
- `assets/brand/logo-horizontal-light.svg`, `assets/brand/logo-horizontal-dark.svg`, `assets/brand/og-cover.svg`, `assets/brand/og-cover.png`
- `lua-nuoc-ai.html`, `css/puzzle.css`, `js/puzzle-game.js`, `js/tet-journey.js`, `js/puzzle-levels.js`
- `studio.html`, `js/studio-integration.js`, `css/studio-theme.css`
- `duong-dua-co-dien.html`, `serve.cjs`, `robots.txt`, `sitemap.xml`
- `tests/event-and-rewards-test.cjs`, `PROJECT_FINAL_REPORT.md`, `PROJECT_HANDOFF.md`

## Architecture Decisions
- `js/tet-journey.js` is the single source of truth for the 5 worlds, 5 Ấn Khai Xuân, 16-char `HAPPY NEW YEAR 2027`, and 20/40/60★ milestones across both website and game.
- `js/puzzle-game.js` never reads accessory offsets directly (`tests/studio-offsets-test.cjs` enforces this); Studio pre-renders custom sprites so accessories have zero impact on hitboxes/physics.
- All image data restored from `localStorage` is strictly validated against `/^data:image\/(png|jpeg|webp);base64,/i`.

## Known Bugs / Risks
- None blocking release. `localStorage` quota (~5 MB) is shared between custom character PNG sprites and game progress; Studio warns if saving fails.

## Tests Completed
- All 11 test files in `tests/*.cjs` passed (0 failures).
- Local HTTP server probe on `serve.cjs` passed 10/10 routes with HTTP 200 and verified MIME types.

## Instructions for Next AI Model
1. Check `git status` and `git log -n 5` before making edits.
2. Run all `tests/*.cjs` after any change to `js/`, `index.html`, `lua-nuoc-ai.html`, or `studio.html`.
3. Never fabricate event dates, venues, or sponsors; only update `#thong-tin` with verified data.
