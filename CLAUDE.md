# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

All commands run from `web/`:

```bash
pnpm dev        # Start dev server (Next.js)
pnpm build      # Production build
pnpm start      # Start production server
pnpm lint       # Run ESLint and check that the CV files are up to date
pnpm test       # Run the tests. They fail under 100% coverage of the files listed in vitest.config.mts
pnpm cv         # Build and print the CV pages to public/*.pdf (needs Chrome)
```

## Stack

- **Framework**: Next.js 16 (App Router, strict TypeScript)
- **Styles**: Tailwind CSS v4, plus component classes in `app/globals.css`
- **3D**: plain WebGL 2, without libraries, loaded with a dynamic import
- **Motion**: CSS transitions and scroll-driven animations (`animation-timeline`). No animation library
- **Fonts**: Hubot Sans (display, variable width) and Mona Sans (text)
- **Tests**: Vitest, for everything with logic that does not need a screen
- **Package manager**: pnpm

## Architecture

```
proxy.ts              ← Redirects / to /es or /en, or gives the CV as text to a terminal
app/[lang]/           ← Root layout, main page, quick/ and cv/ pages, all static
app/api/cv/           ← The CV for programs: JSON Resume or plain text
app/llms.txt/         ← Summary for AI assistants
app/journey.css       ← Styles of the main page
app/quick.css         ← Styles of the quick version
app/cv.css            ← Styles of the CV, for screen and paper
components/
  journey/            ← Main page: WallProvider, nav and one Beat per scene
  hero/ experience/ project/ stack/ practice/ contact/  ← Sections of the quick version
  cv/ shared/
data/
  portfolio.ts        ← Personal content, oldest role first
  copy.ts             ← Interface text
  journey.ts          ← Text of the main page
hooks/                ← React bindings for video, scroll and keyboard
lib/
  cv/                 ← The CV as JSON and as text, and which one a request wants
  wall/               ← Wall of pins, no React inside
    shaders/          ← One file per pass
    scenes/           ← What the wall draws in each section
  engraving/          ← Portrait made of lines of the quick version, no React inside
  guilloche.ts        ← Curves of security printing, drawn on the server as SVG
  silhouette.ts       ← Separates the person from the backdrop, shared by both portraits
tests/
```

### The wall (main page)

Every scene must show something true: a real portrait, real years, the real sound of a video, the real answer of the server. A simulated purchase was removed because it looked good and said nothing. Do not bring back fake requests.

**Frame.** Everything about each pin lives in textures, one texel per pin, so JavaScript costs almost nothing. The passes run in this order:

1. The scene paints two tiny canvases (`stage.ts`): `shape` (red is height, green is amber light, blue is light of its own) and `color`. Coordinates go from -1 to 1, so scenes do not depend on the number of pins. Still scenes paint once per `stage.turn`.
2. `settle` turns that picture into what each pin wants. A new picture spreads from one point. Videos and the waves of the portrait are read here, never in JavaScript.
3. `simulate` moves the pins: a spring per pin plus a ripple shared with the neighbours. `firmness` makes the springs follow fast motion.
4. `shine` works out sky, sun and lamp once per pin, by walking over the heights. There are no shadow maps.
5. `pins` draws three faces per pin, built from the number of the vertex. There is no geometry to send, and pins touch each other: gaps would show the background.
6. `finish` adds light that bleeds, film tones, and the shade behind the text.

**Rules.**

- Sizes in shaders are multiplied by `density`, or the wall would behave differently with more pins.
- A vertex sampler and a fragment value cannot share a name. Values that are interpolated on faces thinner than a pixel go out of range, so they are clamped.
- `pace.ts` chooses the detail from the time of each frame, and the change is not seen. When not even the lowest level works, the wall stays still. With `prefers-reduced-motion` it is still too, and draws only when something changes.
- On phones a scene paints every other frame. Sending the two canvases is what costs the most there, and the springs fill the gaps.
- Phones only share their tilt with a secure page (`https` or `localhost`), and iPhones never do without a permission. The hint about tilting appears with the first reading of the sensor.
- Do not resize textures with `blitFramebuffer`: some drivers leave rows without writing. Use the `copy` pass.
- The canvas is `100lvh` tall, so it does not change when the bars of a phone browser hide.
- `Wall.create` fails without WebGL 2, and the page shows the real photo with a link to the quick version.

**Sections.**

- Sections overlap by one screen, so their texts never scroll: they change in place at the same moment as the wall. `lib/wall/stops.ts` is the only place that decides which section is on screen. `stay` is the scroll each one takes, in screens; keep the page around ten screens. The scroll itself is always the native one, with no snapping or hijacking.
- Links stop in the middle of each section, where the wall is at rest (`scroll-margin-top` in `journey.css`). They jump, and the wall is what moves.
- Text of a section must fit in one screen, or its end cannot be reached. Screens under 30rem of height scroll as usual.
- The text of the other sections is only transparent. `visibility: hidden` would hide it from screen readers, the Tab key and the search of the browser.
- Text over the wall uses `--ink` or `--ink-soft`, both close to white. Mid grays are hard to read on it.

**Scenes.**

- The portrait takes its height from the same depth map as the quick version, and the camera looks at it almost straight. More pan or height stretches the face.
- `career.ts` is one strip with all the jobs, which flows through the pins with the scroll. Jobs use a generic symbol (`emblems.ts`). Never draw services, connections or vendors of a client or employer.
- The clip has its real sound next to it. `scripts/clip-sound.py` makes it from the published video, and a test checks that every clip has its own.
- DespieceTech: say what the system does, never how. Its steps, tools and services are private, in the pages, the CV, the code and these documents. A test checks it.
- That project is built with the help of AI, and the page says so. Do not write that he coded it alone.
- MedSchedule is a blister pack (`doses.ts`): seven days, one dose every 8 hours. Pressing a dose takes it or puts it back, and the next one is amber.
- The display font draws a barred zero, so big zeros on the wall use the letter O.

### The CV for programs

- `curl -L diegomeneses.dev` prints the CV. `proxy.ts` recognizes terminals and asks `/api/cv` for text with the `Accept` header, because a route does not see the query of a rewrite.
- `/api/cv` answers with JSON Resume by default, `?format=text` and `?lang=es` change it, errors follow RFC 9457, and an `ETag` avoids sending the same thing twice.

### The quick version

- The idea is a banknote engraving, because Diego works with payments. Lines are the only ornament. Nothing simulates an app or sends fake requests.
- `lib/engraving` draws the portrait with one set of lines. `relief.ts` turns the photo and its depth map into light, height and halo; the shader builds each line from its index, so there is no geometry to send. It stops off screen, and without WebGL the photo is shown.
- Lines bend by real depth, but take the light of the place where they end up, so the face keeps its features. Do not move features by invented heights: the face stops looking like him.
- `public/avatar.jpg` is the real photo (400 px, the only copy). `avatar.webp` is the same photo enlarged with SeedVR2 3B, the head apart from the rest, and it is only for effects: the model changed the glasses a little. `avatar-depth.webp` belongs to it. To change the photo, run MoGe 2 on it and on the head crop, then `scripts/portrait-depth.py`.
- Each job has a seal with one petal per month, drawn on the server by `Rosette.tsx`. Its layers turn against each other on scroll.
- `lib/silhouette.ts` measures exact distances, so the halo and the waves of both portraits are round.
- The MedSchedule screenshots are real screens of the app, with made up data. When the app changes, run it and then `node scripts/medschedule-shots.mjs`.
- Parallax lives at the end of `quick.css`. It needs no JavaScript, and browsers without support show the final state.
- Use `overflow: clip`, not `hidden`, around scroll-driven animations: `hidden` creates a scroller and freezes them.
- Anything absolute inside `.reels`, like `sr-only` text, needs a positioned parent or it widens the page on phones.

### The CV

- `/cv` is one white sheet for screen and paper. `scripts/cv-pdf.mjs` prints it to `public/Diego-Meneses-CV-{ES,EN}.pdf` and saves a hash of its sources; `pnpm lint` compares it, so the PDF cannot fall behind the site.
- Keep it in two letter pages, with the current job and the previous two on the first one. Check both languages after a change.
- Recruiters load it into hiring systems (ATS), so keep it simple: one column, common section titles, `MM/YYYY` dates after each title, skills with years as plain text. No charts, no facts row, no negative letter-spacing, no text inside SVG.
- The photo is the original `avatar.jpg`, flush with the bottom right of the header, which has the same gray as its backdrop, so no frame is needed. Diego did not want a ring around it: ornaments like that look bad on paper.
- No `position` or `z-index` inside `.cv`: Chrome writes positioned text after the rest, and hiring systems read the PDF out of order. Extract the text after layout changes and check that the name comes first.
- Content wider than the page makes Chrome shrink the whole PDF. Check that the text is still 9.5 pt after touching the header.

### i18n

- Text uses `BilingualText`: `{ es: string; en: string }`.
- The language comes from the URL. Server Components read `params.lang` and pass `lang` down.
- Never hardcode visible text in components; add it to `data/`.

## Conventions

- Server Components by default; `"use client"` only for hooks, events or motion. Never in `layout.tsx` or `page.tsx`.
- Clips in `public/project/` autoplay without sound, so pick stretches with no full-frame flashes.
- After changing the first section, run `node scripts/og-images.mjs`: it takes the pictures for social networks.
- Respect `prefers-reduced-motion` in every new animation.
- Components: PascalCase, one per file, default export, about 80 lines at most.
- No `any`.
- Do not publish email or phone. Contact is through LinkedIn. A test checks the CV for programs.

## Design

The main page (`/es`, `/en`) is immersive on purpose; the rules below about lines and glows apply to the quick version (`/quick`). On the main page amber light still means live, name, role, LinkedIn and CV stay on the first screen, and the CV is always in the menu bar.

- Recruiter first: name, role, current job and CV must be clear in the first screen, without scrolling.
- Sober, elegant and technical: neutral graphite, fine lines, condensed display titles, no color blocks and no grid of panels.
- Amber (`signal`) means live, like the current job. Never decoration.
- Every ornament says something true: petals are months, bands are years.
- Project clips rest in gray and get their color when chosen, so they do not fight the page. On touch screens they always have color.
- Only show published reels, and update their view counts together.
- The contact copy stays neutral.
- Avoid cards, glows, decorative gradients, uppercase labels and generic fade-up entrances.
