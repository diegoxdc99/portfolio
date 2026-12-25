import { bandPath } from '@/lib/guilloche'

const LAYERS = [
  { id: 'band-back', path: bandPath({ length: 2200, height: 150, wave: 275, knot: 440, strands: 10 }) },
  { id: 'band-front', path: bandPath({ length: 2200, height: 250, wave: 220, knot: 1100, strands: 14 }) },
]

/** Border of a banknote. Its two layers slide against each other on scroll. */
export default function Band() {
  return (
    <div className="guilloche" aria-hidden>
      {LAYERS.map(({ id, path }) => (
        <svg key={id} viewBox="200 -130 1800 260" preserveAspectRatio="xMidYMid slice" className={id}>
          <path d={path} />
        </svg>
      ))}
    </div>
  )
}
