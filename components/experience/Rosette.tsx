import { ringPath } from '@/lib/guilloche'

interface RosetteProps {
  id: string
  /** One petal per month. */
  months: number
  label: string
  /** Changes the weave, so no two seals look the same. */
  variant: number
}

interface LayerProps {
  id: string
  className: string
  path: string
  petals: number
  copies: number
}

/** The same curve several times, each one turned a fraction of a petal. */
function Layer({ id, className, path, petals, copies }: LayerProps) {
  return (
    <svg viewBox="-200 -200 400 400" className={`rosette-layer ${className}`}>
      <path id={id} d={path} />
      {Array.from({ length: copies - 1 }, (_, i) => (
        <use key={i} href={`#${id}`} transform={`rotate(${((360 / petals / copies) * (i + 1)).toFixed(3)})`} />
      ))}
    </svg>
  )
}

const WEAVES = [
  { twist: 0.9, echo: 0.25, crown: 34, inner: 12, depth: 40 },
  { twist: 0, echo: 0.5, crown: 22, inner: 8, depth: 52 },
  { twist: 1.8, echo: 0, crown: 46, inner: 18, depth: 28 },
  { twist: 0.4, echo: 0.65, crown: 38, inner: 5, depth: 46 },
  { twist: 2.4, echo: 0.1, crown: 26, inner: 10, depth: 50 },
  { twist: 0, echo: 0, crown: 52, inner: 14, depth: 26 },
]

/** Security seal of a job, drawn on the server. Its layers turn against each other on scroll. */
export default function Rosette({ id, months, label, variant }: RosetteProps) {
  const { twist, echo, crown, inner, depth } = WEAVES[variant % WEAVES.length]

  return (
    <div className="rosette">
      <Layer
        id={`${id}-crown`}
        className="rosette-crown"
        path={ringPath({ petals: months, radius: 196 - crown, depth: crown, twist, echo })}
        petals={months}
        copies={5}
      />
      <Layer
        id={`${id}-core`}
        className="rosette-core"
        path={ringPath({ petals: inner, radius: 186 - crown * 2 - depth, depth, twist: twist / 2, echo: echo / 2 })}
        petals={inner}
        copies={9}
      />
      <p className="rosette-label">
        <span>{months}</span> {label}
      </p>
    </div>
  )
}
