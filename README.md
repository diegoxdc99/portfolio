# Diego Meneses, portfolio

Portfolio and CV of Diego Meneses, senior backend engineer: [diegomeneses.dev](https://diegomeneses.dev).

The main page is a wall of almost 200,000 pins with real physics. It forms his portrait, carries ten years of jobs through the pins as you scroll, plays the videos of his personal project next to their real sound, holds a week of doses of his open source app, and ends with the real answer time of the server. It reacts to the pointer, and on a phone to the tilt of the hand.

`/es/quick` and `/en/quick` are a lighter version of the same content for someone in a hurry, engraved like a banknote: the portrait is made of lines, and each job has a seal with one petal per month. `/es/cv` and `/en/cv` are the CV, also available as PDF.

## The CV also has an API

```bash
curl -L diegomeneses.dev                                # plain text, for a terminal
curl https://diegomeneses.dev/api/cv?lang=en            # JSON Resume
curl https://diegomeneses.dev/api/cv?format=text        # plain text, without color
```

The format comes from the address or from the `Accept` header, the language from the address or from `Accept-Language`, errors follow [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457), and an `ETag` avoids sending the same thing twice. [`/llms.txt`](https://diegomeneses.dev/llms.txt) has a summary for AI assistants.

## How the wall works

There is no 3D library. Everything about each pin lives in textures, and a few WebGL 2 passes update them on the graphics card:

1. The scene paints a tiny picture, one pixel per pin.
2. `settle` spreads it over the wall from one point.
3. `simulate` moves each pin with a spring, plus a ripple that it shares with its neighbours.
4. `shine` works out the light that reaches each pin, shadows included.
5. `pins` draws them, without sending any geometry.
6. `finish` adds light that bleeds and film tones.

The wall measures its own frames and changes the number of pins to stay smooth. Where it cannot, it stays still, and without WebGL 2 the page shows a photo. The code is in [`lib/wall`](lib/wall).

## Stack

- **Next.js 16** (App Router, static pages, TypeScript)
- **Tailwind CSS v4**
- **WebGL 2** without libraries
- **CSS scroll-driven animations** for the parallax of the quick version
- **Vitest**, with 100% coverage of everything that has logic and does not need a screen

## Local development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). It redirects to `/es` or `/en` depending on the browser. Before a change is ready, `pnpm lint` and `pnpm test` have to pass.

Set `NEXT_PUBLIC_SITE_URL` to the public domain so canonical links and the share image use it. On Vercel the production domain is detected automatically.

## Editing content

| What | Where |
| --- | --- |
| Quick facts, project, experience, skills, links | `data/portfolio.ts` |
| Interface text | `data/copy.ts` |
| Text of the main page | `data/journey.ts` |
| Project clips and covers (published reels only) | `public/project/` |
| Sound of the clips | `public/project/*-sound.webp`, made by `scripts/clip-sound.py` |
| Screenshots of MedSchedule | `public/medschedule/`, made by `scripts/medschedule-shots.mjs` |
| Images for social networks | `public/og-*.jpg`, made by `scripts/og-images.mjs` |

Every text has an `es` and an `en` version. The CV at `/es/cv` and `/en/cv` uses the same data.

The PDF files in `public/` are a print of those pages. After changing the CV or its data, run `pnpm cv` (it needs Chrome) and commit the result. `pnpm lint` fails while the files are out of date. Years per technology count up to the day the files were made, so run it now and then even without changes.
