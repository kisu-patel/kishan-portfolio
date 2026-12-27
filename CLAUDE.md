# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Personal portfolio for **Kishan S. Patel** — UI/UX Designer, Ahmedabad, India.

**Stack**: Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS + Framer Motion.

On **desktop** the portfolio has two modes:
- **Canvas mode** — A horizontal film-strip of frames the visitor pans and zooms. Sprocket holes above/below, cinematic intro on load, floating bottom pill for navigation.
- **Presentation mode** — A fullscreen slide deck triggered by the "Present" button. Entirely separate components and data from canvas mode.

On **mobile/touch** an entirely separate "vertical film reel" renders instead (see [Mobile render path](#mobile-render-path-the-third-path)). [page.tsx](app/page.tsx) picks the path at runtime via `useIsMobile()`; the canvas/presentation code never mounts on phones.

The old static site (`index.html`, `styles.css`, `script.js`) remains in the repo root but is superseded by the Next.js app.

## Commands

```bash
npm run dev        # http://localhost:3000 (Turbopack)
npm run build      # production build + type-check
```

**Static export:** `next.config.mjs` sets `output: 'export'` + `trailingSlash: true`, so `npm run build` writes a static site to `out/` (there is no `next start` server and **no API routes**). `basePath` comes from `NEXT_PUBLIC_BASE_PATH` (`/kishan-portfolio` in the Pages workflow, empty locally). `next/link` adds it automatically; plain `<img src>` / `<a href>` to `public/` files must use `asset()` from `lib/site.ts`. Don't run `npm run build` while `npm run dev` is running: both use `.next/`, and the dev server breaks (fix: stop it, `rm -rf .next`, restart).

`npm run build` (`next build`, which runs `tsc` across all routes) is the **only** automated correctness gate — there is **no test runner and no lint/ESLint setup** (`npm run lint` does not exist). Don't suggest it.

**Config conventions:**
- `@/*` is aliased to the project root in `tsconfig.json` — import via `@/components/...`, `@/lib/...`. `strict` mode is on; new code must be fully typed.
- `next.config.mjs` sets `images: { unoptimized: true }` (no Next image optimization — relevant given the many large `public/work/**` images). The site is a static export (see Commands).

## Critical architecture: THREE separate render paths

**This is the most important thing to know.** The same content is rendered by three fully independent code paths, each with its own copy of the data:

| | Canvas frames | Presentation slides | Mobile reel |
|---|---|---|---|
| Files | `components/frames/*.tsx` | `components/PresentationSlides.tsx` | `components/mobile/scenes.tsx` |
| Data | inline per-frame | top-level consts in `PresentationSlides.tsx` | `lib/mobileContent.ts` |
| Shown when | desktop, always on canvas | desktop, "Present" button | mobile/touch viewport |

**Editing one path does NOT update the others.** When content changes (a stat, a project, contact info), update all three. The canonical facts (employer, dates, email, project copy) are duplicated across `components/frames/*`, `PresentationSlides.tsx`, `lib/mobileContent.ts`, and `app/resume/page.tsx` — a shared content layer would be a worthwhile future refactor.

`PresentationSlides.tsx` holds its own data arrays at the top of the file: `SVCS`, `PROC_STEPS`, `SKILL_DOMAINS`, `TIMELINE_ENTRIES`, `CONTACT_CARDS`, `TOOL_ITEMS`, `METHOD_ITEMS`, `AI_TOOLS`, `MODULES_GRID` — **plus** `SPECS` and `TOOLS_LIST` (About slide).

**Exception — Work is shared, not duplicated:** the Work body (project list, process bars, `CaseStudyBlock` problem→solution + light/dark screenshot viewer, contributions, outcome, `ProjectMockup`) lives in [components/WorkShowcase.tsx](components/WorkShowcase.tsx) and is rendered by BOTH `SlideWork` and the canvas `WorkFrame`. All three paths (slide, canvas, mobile Work scene) read `PROJECTS` from `lib/content.ts` — the 4 projects `rum`, `dashboard` (AI Dashboards), `metric`, `elements`; screenshots in `public/work/rum/`, `public/work/dashboard-ai/` and `public/work/design-system/` (all sanitized: no Motadata/ObserveOps/Mira/customer names in the images). Edit Work content there, once. The showcase's scroll area carries `data-canvas-scroll`, which `useCanvas.ts`'s wheel handler honours (native inner scroll while it has room, otherwise the canvas pans). Each `Slide*` function reads from these; `SLIDE_MAP` at the bottom wires them to frame IDs. Note the deck is **hardcoded to 7 slides** — `SlideHeader` "NN / 07" strings and per-slide `BgNum` digits are literals, not derived from `FRAMES.length`, so adding/removing a slide means editing each by hand.

### State flow

`page.tsx` is the single source of shared UI state.
- `canvasState` `{ tool, displayScale, selectedId }` flows **UP** from `useCanvas.ts` via `Canvas.onStateChange` (the canvas transform lives in DOM mutation, mirrored to React only for display).
- `presentationMode` is owned by `page.tsx` and flows **DOWN** to `Canvas` (lock + navigate) and `BottomNav` (hides itself).
- **Slide↔frame sync is by side-effect, not shared state**: advancing a slide calls `flyTo` on the locked, hidden canvas, which updates `selectedId`, which flows back up. The current frame index is derived **independently in both `page.tsx` and `Canvas.tsx`** — changing `FRAMES` ordering can desync them.

## Blueprint layout (Nebula skin, desktop)

> **Retired — not reachable in the app.** `page.tsx` no longer mounts it; the files are kept on purpose (don't delete). The rest of this section describes how it worked.

When the skin is `nebula` on desktop, `page.tsx` renders **`components/blueprint/BlueprintSite.tsx`** instead of the canvas: one long-scroll "technical drawing sheet" (sticky mono nav with scroll-position section tracking + progress, fixed edge rulers A–G / 1–8, rotated sheet label, grid-paper background, oversized Archivo headlines with the accent square, outlined "UX" letters, clipped photo + "query" stat readout, scroll-driven horizontal Experience timeline (`Journey`: a tall wrapper with a sticky viewport; `useScroll` on the page's own scroll container — passed down via `ScrollRootCtx` — maps vertical scroll to the track's `x`, `STEP_VH` per stop; the big year / flag / counter follow the card nearest the fixed marker; ←/→ and node clicks scroll the page to that stop), Services/Process/Toolkit/Contact sheets, `← Canvas view` button that switches the skin back to Figma). It is effectively a **fourth render path**, but it reads `lib/content.ts` (like mobile) and embeds `WorkShowcase` for Work, so content edits there flow through; only its own headline copy ("Designing clarity for complex data.", "What I design", etc.) lives in the file. Colours are theme variables only. Mobile is unaffected (always `MobileApp`).

## UI chrome: live vs dead components

On desktop `page.tsx` renders only `Canvas`, `BottomNav`, and (conditionally) `PresentationSlides`; on mobile it renders `MobileApp` instead. `GlobalCursor` is mounted once in `app/layout.tsx`, so it applies to **all routes** (`/`, `/resume`, `/work/[slug]`) — a custom cursor (fast dot + lagging ring + click ripples) whose hover/grab state is detected via `event.target.closest('a, button, [role=button], .cursor-grab')`; the `.cursor-grab` class is toggled by `Canvas` based on the pan tool. It **early-returns on touch devices** (`pointer: coarse`), where `globals.css` also restores the native cursor.

**`components/Toolbar.tsx` and `components/LayersPanel.tsx` are dead code** — imported nowhere (leftovers from an earlier Figma-chrome layout that `BottomNav` replaced). Editing them has no effect in the running app; wire them up or delete them first.

## Canvas architecture

**Coordinate system**: Frames sit at absolute `(x, y)` in canvas space. The world `<div>` gets `transform: translate(panX, panY) scale(scale)` with `transform-origin: 0 0`. Pan/zoom uses direct DOM mutation — not React state — for 60fps performance. React state only updates for zoom display and `selectedId`.

**flyTo / zoom math** (constants in `useCanvas.ts`):
```
targetScale = min((vw - 2*pad) / frame.w, (vh - 2*pad) / frame.h, 1.3)
targetX     = vw/2 - (frame.x + frame.w/2) * targetScale
targetY     = vh/2 - (frame.y + frame.h/2) * targetScale
```
Zoom toward cursor: `newPanX = cursorScreenX - (cursorScreenX - panX) * (newScale / oldScale)`; zoom factor `= 1 - delta*0.0008`. Global clamp `MIN_SCALE=0.06`, `MAX_SCALE=3`; initial scale `0.38`. Pads differ by operation: `flyTo` pad=80 (cap 1.3), `fitAll` pad=100 (no cap beyond `MAX_SCALE`), cinematic intro pad=80 (cap 1.25).

**CanvasHandle**: `Canvas.tsx` uses `useImperativeHandle` to expose four members — `flyTo`, `fitAll`, `getState` (returns `{ tool, displayScale, selectedId }`), and `setTool`. `page.tsx` only consumes `flyTo`/`fitAll`; `getState`/`setTool` are effectively unused leftovers for the orphaned `Toolbar`.

**Frame registry**: `lib/frames.ts` exports `FRAMES`, which is **generated** by mapping over the `ORDER` array (not hand-edited). Each `FrameDef` has `id, label, number ('01'..'07'), x, y, w, h, color`. `y` is always `0`, `h` is always `FRAME_H` (780), and `x` is **computed at load** by accumulating `WIDTHS` with `GAP=60` and centering — not a hardcoded literal. `FRAME_MAP` (id→frame `Map`) and `getFramesBounds()` (used for the initial fit-all) live alongside.

**Cinematic intro** — two independent, separately-timed mechanisms: (1) `useCanvas.ts` frames the `about` frame on mount, then at 1900ms calls `fitAll(true)` and sets `introComplete=true`; (2) `Canvas.tsx` renders a separate full-bleed black `#050505` overlay (film title + loadBar) that fades at 300ms and unmounts at 1200ms. `WayfindingHint` appears after `introComplete` and auto-fades over ~10s.

**Film strip visuals** — the sprocket-hole strip and the animated Figma-style prototype-flow arcs (moving packet dots between frames) are drawn by `FilmStrip()` in `Canvas.tsx`; that's where film-strip visual edits go.

## Presentation mode

`BottomNav` "Present" button → sets `presentationMode` in `page.tsx` → `PresentationSlides` renders as a fullscreen overlay and the canvas is locked. The active slide is `SLIDE_MAP[FRAMES[idx].id]`, so **every `SLIDE_MAP` key must exactly equal a `FRAMES` id or the slide silently renders nothing**.

The **keyboard handler lives in `Canvas.tsx`** (a `useEffect` gated on `presentationMode`), NOT in `PresentationSlides.tsx`: `←`/`→` **and** `↑`/`↓` navigate (wrapping circularly via modulo), `Escape` exits. `PresentationSlides.tsx` only renders the visual arrow buttons, kbd hints, and Exit button. Navigation works by calling `flyTo` on the locked, hidden canvas (see State flow above).

## Mobile render path (the third path)

On a touch/narrow viewport, [page.tsx](app/page.tsx) renders `MobileApp` instead of the canvas — a **vertical "film reel"**: scroll-snapped full-height scenes with fixed sprocket rails, a top `NN / 07` counter, a scroll-progress bar, and a bottom dot-nav. The desktop canvas/presentation components never mount on mobile.

- **Detection** — `hooks/useIsMobile.ts` returns `boolean | null` (`null` until mounted → `page.tsx` shows a branded `Splash` to avoid a hydration flash). "Mobile" = `max-width: 768px` **or** a coarse pointer ≤1024px (catches phones in landscape).
- **Shell** — `components/mobile/MobileApp.tsx` owns the scroll container (`.mobile-reel`), the active-scene `IntersectionObserver` (root = the reel, threshold 0.5), the rAF-throttled scroll-progress, the dot-nav (`scrollIntoView`), and a brief cinematic intro overlay (skipped under `prefers-reduced-motion`). It maps `SECTIONS` (from `lib/mobileContent.ts`, mirrors `lib/frames.ts` ORDER) → scene components.
- **Scenes** — `components/mobile/scenes.tsx` has the 7 scene components (`AboutScene`…`ContactScene`), all reading from `lib/mobileContent.ts`. `AboutScene` is a bespoke hero; the rest use the shared `SceneHead`.
- **Primitives** — `components/mobile/primitives.tsx`: `Reveal` (scroll-in via `whileInView`), `SceneHead` (`NN / 07` + title + divider + meta), `Chip`, `CountUp`. Layout/typography helpers (`.m-wrap`, `.m-title`, `.m-card`, `.m-chip`, `.mobile-reel`, `.sprocket-rail`, `.m-nav`, etc.) live in `app/globals.css`.
- **Touch quirks** — `globals.css` globally hides the cursor (`cursor: none`) for the desktop `GlobalCursor`; a `@media (pointer: coarse)` block restores it, and `GlobalCursor.tsx` early-returns on touch. The Contact scene POSTs to the same `/api/contact` route as the other two paths.

## Shared graphics & slide-composition helpers (in PresentationSlides.tsx)

Decorative primitives (autonomous, not exported): `SpinArc`, `OrbDot`, `ConcentricRings`, `Bracket`, `ScanLine`, `StatChip`.

The actual building blocks for composing a new slide also live here: `SlideHeader` (top label + "NN / 07"), `BgNum` (giant background slide number), the `SP` padding const, `SplitText`, `AnimCount` (animated counter), `TiltPhoto` (3D tilt), `Particles`, and the `useMouseSpring` parallax hook.

## Light / dark theme

The whole site (canvas, presentation, mobile) has a **dark (default) and light theme**, toggled by `ThemeToggle` (sun/moon) in `BottomNav`, the presentation top bar, and the mobile bottom nav.
- **Every colour is a CSS variable.** Inline styles use `var(--c-686460)` / `rgba(var(--rgb-ffffff), 0.05)` instead of literals. The palette lives in **`app/theme.css`, which is GENERATED** by `scripts/themeify.py`: `:root` = original dark value, `[data-theme='light']` = derived light value. Near-black shades used as *text* (`color:`) get a separate `--t-*` variable so faint labels become readable grey in light mode instead of the paper colour; white hairlines scale their alpha by `--ink-a` (1 dark / 1.8 light). Light-only surface tweaks (frame shadows, nav shadow) are in `LIGHT_EXTRAS` in the script.
- **Adding a colour:** write a plain hex / `rgba()` literal, then run `python3 scripts/themeify.py` — it converts new literals and rebuilds `theme.css` (re-runnable; tune the light mapping in `light_of()`). Deliberately left as literals: brand/tool logo colours, screenshot-frame backgrounds, `rgba(0,0,0,…)` shadows, and `accentColor:` data values (code appends hex alpha to them, e.g. `` `${svc.accentColor}38` ``). For a *themed* dark overlay use `rgba(var(--rgb-080808), a)`, not `rgba(0,0,0,a)`.
- **Mechanics:** `hooks/useTheme.ts` flips `<html data-theme>`, persists to `localStorage.theme`, and syncs callers via a `themechange` event; `THEME_BOOT_SCRIPT` (inlined in `app/layout.tsx` `<head>`) applies the saved / OS-preferred theme before first paint. The Work showcase screenshots follow the site theme by default (its own Dark/Light switch still works).
- **Live skins: `figma` (default) and `studio` (3D desk, see below).** Nebula and Washi were removed from the site at Kishan's request, but their files stay (`SkinToggle.tsx`, `components/blueprint/`, skin blocks in `theme.css` / `themeify.py`, fonts in `layout.tsx` with `preload: false`). To restore one: re-add it to `SKINS` and `THEME_BOOT_SCRIPT` in `useTheme.ts`, render `SkinToggle` next to each `ThemeToggle`, and for Nebula bring back the `skin === 'nebula'` → `BlueprintSite` branch in `page.tsx`. The next bullet describes the original setup.
- **Skins (Figma / Nebula / Washi):** independent of light/dark, `SkinToggle` (pill next to every `ThemeToggle`, cycles the three) sets `<html data-skin>` via `useSkin()` / `SKINS` in `hooks/useTheme.ts` (persisted as `localStorage.skin`, applied by `THEME_BOOT_SCRIPT`). `figma` = the original warm grey + gold. `nebula` ("technical") = ink-violet surfaces, lavender paper, electric-violet accent, blueprint grid on canvas + frames, Archivo (display + body), JetBrains Mono frame numbers. `washi` ("creative") = paper-grey + charcoal ink, vermilion seal accent, paper grain, Shippori Mincho serif titles (not uppercased), Zen Kaku Gothic New body, Newsreader italic frame numbers. Each skin's palette is a re-tint generated by `skin_of()` / the `SKINS` dict in `themeify.py` as `[data-skin=X]` and `[data-skin=X][data-theme='light']` blocks; skin fonts, grids and shadows are in `LIGHT_EXTRAS`. Fonts are loaded in `app/layout.tsx` (`--font-archivo`, `--font-jetbrains`, `--font-mincho`, `--font-kaku`, `--font-newsreader`). To add a skin: add it to `SKINS` in both `themeify.py` and `useTheme.ts`, the boot-script whitelist, and any fonts/extras.
- **Not themed:** `/resume` (own dark + print styles), `opengraph-image.tsx`, and the dead `Toolbar` / `LayersPanel`.

## Design tokens & fonts

Two parallel token systems exist — keep them in sync (`accent #c8a96e` is duplicated in both):
- **Tailwind theme** (`tailwind.config.ts`): colors `canvas #1e1e1e`, `panel #2c2c2c`, `panel-border #3d3d3d`, `accent #c8a96e`, `frame-bg #111111`; font utilities `font-display` / `font-body`. The `content` glob covers only `./app` and `./components` — **Tailwind class strings written in `lib/` are purged** and never generated.
- **Raw CSS vars on `:root`** (`app/globals.css`): `--fg`, `--fg-2`, `--fg-3`, `--accent`, `--ease cubic-bezier(0.16,1,0.3,1)`, and the font aliases `--font-display: var(--font-antonio)` / `--font-body: var(--font-inter)`. `globals.css` also globally applies `cursor: none` (app supplies its own cursor) and `overflow: hidden` on `html/body` (no native scroll — pan/zoom handles all movement).

`app/layout.tsx` defines the raw next/font variables `--font-antonio` (Antonio, display) and `--font-inter` (Inter, body). **In inline styles, use `fontFamily: 'var(--font-display)'`** — that's the in-codebase convention (used ~25×); the raw `--font-antonio` appears only twice.

## 3D desk theme (skin `studio`)

The second live theme. `figma` ("classic") is the default; the **3D theme** button (`components/ThemeSwitch.tsx`, in `BottomNav` and the mobile nav) switches to it, "Classic theme" switches back, and the choice persists in `localStorage.skin`. `page.tsx` then renders `components/studio/StudioSite.tsx` for **every** screen size (loaded on demand, so three.js never ships to classic visitors).
- **Idea:** an ordinary scrolling page over a realistic 3D desk; each section parks the camera at a familiar object (photo frame, monitor, wall cards, notebook, books, keycaps, phone) while daylight moves from morning to evening. Made for non-technical visitors: plain words, no hidden interactions.
- **Files:** `scene.ts` (plain three.js, metres, desk top at y=0; `STOPS` = camera + time of day per section, must stay in the same order as `STOPS` in `copy.ts`), `StudioSite.tsx` (HTML content, scroll to progress), `copy.ts` (plain-language wording), `studio.css` (own palette, ignores light/dark). The free area for the camera in `StudioSite.layout()` must match the panel sizes in `studio.css`.
- **Content:** facts come from `lib/content.ts`. A new project also needs a line in `PLAIN_PROJECTS` and a plain caption per picture in `PLAIN_SHOTS`; new services/steps need matching entries in `PLAIN_SERVICES` / `PLAIN_STEPS` (same order). Project previews are small copies of each `screens[].light` in `public/studio/thumbs/` (`rum/overview-light.jpg` → `rum-overview-light.jpg`, 360px wide, 16:10 from the top); without one the full picture is used.
- **Music and lights:** `music.ts` plays and loops `public/studio/desk-music.mp3` (Kishan's chosen song by Leberch, 128 kbps copy lowered to about -23 LUFS), downloaded only when the visitor presses Play. `music-composed.ts` is the retired code-generated music (kept, unused). `Studio.setPlaying` spins the record player, `setNight` is the evening mode, `hop` makes a labelled object jump. Steam/record/notes animate at about 30 fps only while in view, never with reduced motion.
- **Monitor:** outside My work it shows a welcome screen drawn in code (`welcome()` in `scene.ts`: name, title, tool dock); in My work it shows the chosen project. The framed photo is unlit (`photoMat`) so the face stays clear in evening mode.
- **Header:** three floating white pills (`.st-bar`: photo + name, menu with a sliding highlight `.st-here`, theme button). `.st-scroll` has a mask so text fades out before it reaches the header; below 1180px the menu becomes a drop-down.
- **Phone and full view:** the phone is an iPhone-style model; its lock screen (`phoneTime` in `scene.ts`) shows India date and time and redraws once a minute. `.st-dock` has a "Back to full view" button in every section except home.
- **Desk objects:** the monitor, keyboard and mouse are modelled in code after an Apple Studio Display, Magic Keyboard and Magic Mouse (no logos). The wall clock shows live India time for every visitor.
- **Performance rules:** it renders only when something changes (plus once a second while the clock is in view); never toggle `light.visible` (recompiles all materials); shadows redraw only when the light moves.
- **Fallback:** without WebGL it shows `public/studio/poster.jpg` behind the same text. Models, textures and HDRI in `public/studio/` are Poly Haven (CC0), downsized.

## Retired game theme ("Wireframe to World")

> **Retired, not reachable.** Kishan found it too complex for non-technical visitors. Files are kept on purpose (don't delete).

`components/play/` + `app/_play/` (a Next.js private folder, so it publishes no page). To restore: rename `app/_play` to `app/play`, link to `/play/`, and make `GlobalCursor` return null on that path. `public/play/kishan.jpg` is still used by the 3D desk.

## Additional pages

**`app/work/[slug]/page.tsx`** — Static server component. Four case studies (`rum`, `metric`, `dashboard`, `system`) are hardcoded in `CASE_STUDIES`; `generateStaticParams` pre-renders all four and unknown slugs call `notFound()`. `generateMetadata` produces per-case-study SEO (`title — Kishan S. Patel`, description = `challenge.slice(0,155)`). Each study carries an `accentColor`, a `process` boolean tuple mapped to `PROC_LABELS` (only `metric` has `process[0]=false`, triggering an "upstream by PM" footnote), and a hardcoded `prev`/`next` chain `rum→metric→dashboard→system`. **Nothing in the canvas/presentation UI links to these pages** — they're reachable only by direct URL and cross-link among themselves via the header dots and prev/next footer. (`WorkFrame.tsx` only links out to Behance.)

**`app/resume/page.tsx`** — Client component, printable resume at `/resume`. Uses `@media print` CSS to switch from the dark theme to a clean white A4 layout when printed. The "Download PDF" button serves the real CV, `public/kishan-resume.pdf` (keep the page text matching it). All content is hardcoded here, and this file is the **source of truth for contact/bio details** (email `kishanpatel4999@gmail.com`, phone `+91 7096855325`, employer "AI Mindarray Systems Pvt. Ltd." / Motadata ObserveOps). Update it directly when resume details change.

**SEO / OG** — `app/opengraph-image.tsx` (`runtime = 'edge'`, hand-built JSX) feeds both OpenGraph and Twitter images. Note a **domain inconsistency**: `layout.tsx` `metadataBase` is `https://kishanspatel.com` but the resume links to `https://kishanp.com`. Marketing stats ("4+ Years", "20+ modules") are hardcoded in both `opengraph-image.tsx` and the layout description — keep them in sync.

## Contact form

There is no server (static export), so all three contact forms (`ContactFrame.tsx`, the presentation Contact slide in `PresentationSlides.tsx`, and `ContactScene` in `components/mobile/scenes.tsx`) call `sendViaEmail()` from `lib/site.ts`, which opens the visitor's mail app with a pre-filled `mailto:` to `CONTACT_EMAIL` (`kishanpatel4999@gmail.com`). The old `/api/contact` route was removed. To get real form submissions, point the forms at a hosted form service (e.g. Formspree) instead.

## Adding a new frame

1. In `lib/frames.ts`: add the `id` to `ORDER` and matching entries to `WIDTHS`, `COLORS`, and `LABELS`. `x` and `number` are auto-derived; `y`/`h` are fixed. `ORDER` and `FRAME_CONTENT` (in `Canvas.tsx`) must stay in lockstep — a missing `FRAME_CONTENT` entry makes the artboard render crash.
2. Create `components/frames/YourFrame.tsx`.
3. Add it to the `FRAME_CONTENT` map in `components/Canvas.tsx`.
4. Add a `SlideYour` function in `PresentationSlides.tsx`, register it in `SLIDE_MAP`, and update the hardcoded "NN / 07" / `BgNum` literals across all slides (the deck count is not derived).
5. **Mobile:** add the section to `SECTIONS` + its data in `lib/mobileContent.ts`, write a `YourScene` in `components/mobile/scenes.tsx`, and register it in the `SCENES` map in `MobileApp.tsx`. The `NN / 07` counters there derive from `SECTIONS.length`, so they update automatically.

## Keyboard shortcuts (useCanvas.ts)

| Key | Action |
|-----|--------|
| `V` | Select tool |
| `H` | Pan tool |
| `Space` + drag | Pan |
| scroll (no modifier) | Pan (2-axis) |
| `Ctrl/⌘ + scroll` | Zoom toward cursor |
| `Ctrl/⌘ + =` / `+` | Zoom in (toward viewport center) |
| `Ctrl/⌘ + -` | Zoom out |
| `Ctrl/⌘ + 0` / `Escape` | Fit all frames |

All shortcuts are suppressed when an input/textarea is focused or when the canvas is locked (presentation mode). Arrow keys navigate **only** in presentation mode (handled in `Canvas.tsx`).

## Assets

Static assets live in `public/` and are referenced as `/filename`. `app/opengraph-image.tsx` is a Next.js image route for social previews. The top level of `public/` also holds `ai-portfolio.png`, `cyber-security.png`, `kishan-profile.png`, `kisu2.png` (an apparent duplicate of `kishan-profile.png`), `kishan-resume.pdf`, and `favicon.svg`.

**Design work images** — raw source files live in `me/designs work/` (Dashboard, Vector, Website, mobile app subfolders — not served by Next.js, and `me/designs work/` is gitignored). Exported copies with clean filenames live in:
- `public/work/dashboard/` — `desktop-1.jpg`…`desktop-7.jpg` and `desktop-10.jpg`…`desktop-20.jpg` (18 files; **`desktop-8`/`desktop-9` are absent**), `desktop-26.png`, `mobile-1.jpg`, `mobile-2.jpg`. All numbered desktop shots are JPG; only `desktop-26` is PNG. Any iterator must skip the 8/9 gap and handle the JPG/PNG split.
- `public/work/mobile/` — `mobile-1…4.jpg` (mobile app screenshots)
- `public/work/freelance/` — `web-1…59.jpg`, `web-60…71.png` (website designs)

`me/details.md` contains Kishan's raw biographical notes used as source of truth for resume and bio copy.

## Deployment
Repo: https://github.com/kisu-patel/kishan-portfolio
Live URL: https://kisu-patel.github.io/kishan-portfolio/
Deployed by `.github/workflows/deploy.yml` (GitHub Actions → Pages) on every push to `main`.
