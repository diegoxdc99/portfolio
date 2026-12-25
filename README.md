# Diego Meneses, portfolio

Portfolio and CV of Diego Meneses, senior backend engineer. The main page is a wall of tens of thousands of 3D pins with real physics. It forms his portrait, charges a purchase only once, shows a symbol of the business behind each job, plays his videos, holds a blister pack with the doses of his open source app and shows his years with each technology. It reacts to the pointer.

`/es/quick` and `/en/quick` are a lighter version of the same content for someone in a hurry, engraved like a banknote: the portrait is made of lines, and each job has a seal with one petal per month. `/es/cv` and `/en/cv` are the CV, also available as PDF.

## Stack

- **Next.js 16** (App Router, static pages, TypeScript)
- **Tailwind CSS v4**
- **three.js** for the wall, loaded on demand
- **WebGL 2** without libraries for the engraved portrait
- **CSS scroll-driven animations** for parallax

## Local development

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). It redirects to `/es` or `/en` depending on the browser.

Set `NEXT_PUBLIC_SITE_URL` to the public domain so canonical links and the share image use it. On Vercel the production domain is detected automatically.

## Editing content

| What | Where |
| --- | --- |
| Quick facts, project, experience, skills, links | `data/portfolio.ts` |
| Interface text | `data/copy.ts` |
| Text of the main page | `data/journey.ts` |
| Project clips and covers (published reels only) | `public/project/` |
| Screenshots of MedSchedule | `public/medschedule/`, made by `scripts/medschedule-shots.mjs` |
| Image for social networks | `public/og-wall.jpg` |

Every text has an `es` and an `en` version. The CV at `/es/cv` and `/en/cv` uses the same data.

The PDF files in `public/` are a print of those pages. After changing the CV or its data, run `pnpm cv` (it needs Chrome) and commit the result. `pnpm lint` fails while the files are out of date. Years per technology count up to the day the files were made, so run it now and then even without changes.
