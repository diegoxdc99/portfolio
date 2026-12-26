import type { CSSProperties } from 'react'
import { pick, techName } from '@/data/copy'
import { portfolio } from '@/data/portfolio'
import { buildBars, careerYears } from '@/lib/stack'
import type { Language } from '@/types'

const BAND_COUNT = 12

/** Each technology is a band of engraved lines between its first and its last year. */
export default function Stack({ lang }: { lang: Language }) {
  const t = pick('stack', lang)
  const [, ...bands] = buildBars(lang, BAND_COUNT)
  const shown = new Set(bands.map(({ name }) => name))
  const others = portfolio.techStack.flatMap(({ keywords }) => keywords.map((name) => techName(name, lang))).filter((name) => !shown.has(name))
  const list = new Intl.ListFormat(lang).format(others)

  return (
    <section id="stack" aria-labelledby="stack-title" className="quick-section">
      <div className="quick-head">
        <h2 id="stack-title" className="quick-title">
          {t.title}
        </h2>
        <p>{t.intro}</p>
      </div>
      <div className="bands">
        <div className="band-years" aria-hidden>
          {careerYears().map(({ year, at }) => (
            <span key={year} style={{ left: `${(at * 100).toFixed(2)}%` }}>
              {year}
            </span>
          ))}
        </div>
        <ul>
          {bands.map(({ name, spans, time, isCurrent }) => (
            <li key={name} className="band" data-current={isCurrent}>
              <span className="band-name">{name}</span>
              <span className="band-track" aria-hidden>
                {spans.map(({ from, to }) => (
                  <span key={from} style={{ '--from': from.toFixed(4), '--to': to.toFixed(4) } as CSSProperties} />
                ))}
              </span>
              <span className="band-time">{time}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="band-others">
        {t.also} {list}.
      </p>
    </section>
  )
}
