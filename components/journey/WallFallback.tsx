import { portfolio } from '@/data/portfolio'

/** For browsers without 3D: the real photo. The first section explains it and links the quick version. */
export default function WallFallback() {
  return (
    // A plain lazy image: it is tiny and most visitors never see it.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={portfolio.basics.avatarUrl} alt="" loading="lazy" width={400} height={400} className="wall-fallback" />
  )
}
