import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bandPath, ringPath } from '@/lib/guilloche'
import { distanceInside, distanceOutside, findBackground } from '@/lib/silhouette'
import { Camera, rangeFor } from '@/lib/wall/camera'
import { mix, parseColor, toLight } from '@/lib/wall/color'
import { buildLayout } from '@/lib/wall/layout'
import { Lights } from '@/lib/wall/lights'
import { LEVELS, Pace } from '@/lib/wall/pace'
import { areStopsStacked, currentStop, findTrip, readStops, type Stop } from '@/lib/wall/stops'
import { followTilt, HandTilt } from '@/lib/wall/tilt'

const POSE = { tilt: 0.5, turn: 0.2, pan: -0.1, x: 0.1, y: -0.2 }

function placeCamera(pose = POSE, lens = { right: 0.18, up: 0.015 }) {
  const camera = new Camera()
  camera.place(pose, 100, { aspect: 1.6, range: rangeFor(236), ...lens })
  return camera
}

describe('camera', () => {
  it('finds the point of the wall that it draws at each place of the screen', () => {
    const camera = placeCamera()
    for (const [x, y] of [[0, 0], [-0.8, 0.6], [0.9, -0.9]]) {
      const point = camera.cast(x, y, 12)
      const [seenX, seenY] = camera.project(point![0], point![1], 12)
      expect(seenX).toBeCloseTo(x, 4)
      expect(seenY).toBeCloseTo(y, 4)
    }
  })

  it('fits the asked number of pins when it looks straight', () => {
    const camera = placeCamera({ tilt: 0, turn: 0, pan: 0, x: 0, y: 0 }, { right: 0, up: 0 })
    expect(camera.cast(0, 1, 0)?.[1]).toBeCloseTo(118, 3)
    expect(camera.cast(0, 0, 0)).toEqual([0, 0])
  })

  it('moves the picture beside the text', () => {
    const camera = placeCamera({ tilt: 0, turn: 0, pan: 0, x: 0, y: 0 })
    expect(camera.project(0, 0, 0)[0]).toBeCloseTo(0.36, 5)
  })

  it('only draws the block of pins on screen', () => {
    const layout = buildLayout(1440, 900, 236)
    const { col, row, across, down } = placeCamera().window(layout)
    expect(across * down).toBeLessThan(layout.cols * layout.rows)
    expect(col + across).toBeLessThanOrEqual(layout.cols)
    expect(row + down).toBeLessThanOrEqual(layout.rows)
  })

  it('draws everything when it sees over the wall', () => {
    const layout = buildLayout(1440, 900, 236)
    const camera = placeCamera({ ...POSE, tilt: 1.5 })
    expect(camera.cast(0, 1, 0)).toBeNull()
    expect(camera.window(layout)).toEqual({ col: 0, row: 0, across: layout.cols, down: layout.rows })
  })
})

describe('layout', () => {
  it('puts the picture beside the text on wide screens and above it on phones', () => {
    const [wide, phone] = [buildLayout(1440, 900, 236), buildLayout(412, 891, 330)]
    expect(wide.isWide).toBe(true)
    expect(wide.cx / wide.cols).toBeGreaterThan(0.6)
    expect(phone.isWide).toBe(false)
    expect(phone.cx / phone.cols).toBeCloseTo(0.5, 1)
    expect(phone.unit * 2).toBeLessThan((330 * 412) / 891)
  })
})

describe('scroll', () => {
  const stops: Stop[] = [
    { id: 'home', scene: 'hero', step: 0, start: 0 },
    { id: 'job-a', scene: 'career', step: 0, start: 1000 },
    { id: 'job-b', scene: 'career', step: 1, start: 2000 },
    { id: 'contact', scene: 'contact', step: 0, start: 3000 },
  ]

  it('changes of section exactly where each one starts', () => {
    expect([0, 997, 998, 1000, 2500, 9000].map((scroll) => currentStop(stops, scroll))).toEqual([0, 0, 1, 1, 2, 3])
    expect(findTrip([], 0, 900)).toBeNull()
  })

  it('rests on each section and travels around the changes', () => {
    expect(findTrip(stops, 0, 1000)).toMatchObject({ current: stops[0], progress: 1 })
    expect(findTrip(stops, 1500, 1000)).toMatchObject({ from: stops[0], to: stops[1], progress: 1 })
    expect(findTrip(stops, 1800, 1000)).toMatchObject({ current: stops[1], from: stops[1], to: stops[2] })
    expect(findTrip(stops, 2000, 1000)).toMatchObject({ current: stops[2], progress: 0.5 })
  })

  it('travels for longer between jobs, which share the same wall', () => {
    expect(findTrip(stops, 1750, 1000)).toMatchObject({ from: stops[1], to: stops[2] })
    expect(findTrip(stops, 2750, 1000)).toMatchObject({ to: stops[2], progress: 1 })
  })

  describe('sections of the page', () => {
    const section = (id: string, top: number, step?: string) => ({
      id,
      dataset: { scene: 'career', step },
      getBoundingClientRect: () => ({ top }),
    })

    function showPage(margin: string, sections: object[]) {
      vi.stubGlobal('window', { innerHeight: 800, scrollY: 100 })
      vi.stubGlobal('getComputedStyle', () => ({ marginBottom: margin }))
      vi.stubGlobal('document', { querySelector: () => sections[0] ?? null, querySelectorAll: () => sections })
    }

    beforeEach(() => showPage('-800px', [section('a', -100), section('b', 900, '1')]))
    afterEach(() => vi.unstubAllGlobals())

    it('are read where they are', () => {
      expect(readStops()).toEqual([
        { id: 'a', scene: 'career', step: 0, start: 0 },
        { id: 'b', scene: 'career', step: 1, start: 1000 },
      ])
    })

    it('change halfway up the screen when they do not overlap', () => {
      showPage('0px', [section('a', -100), { ...section('b', 900), dataset: {} }])
      expect(areStopsStacked()).toBe(false)
      expect(readStops().map(({ scene, start }) => [scene, start])).toEqual([['career', -400], ['', 600]])
    })

    it('may not be there yet', () => {
      showPage('', [])
      expect(areStopsStacked()).toBe(false)
    })
  })
})

describe('light', () => {
  it('reads colors and turns them into light', () => {
    expect(parseColor('#ff8000')).toEqual([1, 128 / 255, 0])
    expect(toLight([1, 0.5, 0])[1]).toBeCloseTo(0.2176, 3)
    expect(mix([0, 0, 0], [1, 1, 1], 0.25)).toEqual([0.25, 0.25, 0.25])
  })

  it('moves from the mood of one scene to the next', () => {
    const lights = new Lights()
    const lamp = { x: 1, y: 2, height: 3, power: 1, reach: 90 }
    const dark = lights.read(lamp)
    lights.move({ sun: 0, rimColor: '#ff9a3c' }, true, 1)
    expect(lights.read(lamp)).toMatchObject({ uSunColor: [0, 0, 0], uLamp: [1, 2, 3], uLampColor: [0, 0, 0] })
    expect(lights.shade[0]).toBeGreaterThan(0.8)
    expect(lights.background[0]).toBeGreaterThan(dark.uBackground[0])
    expect(lights.bloom).toBeCloseTo(0.25)
    lights.move(undefined, false, 0.5)
    expect(lights.bloom).toBeCloseTo(0.625)
  })

  it('moves the sun with the pointer, always out of the wall', () => {
    const lights = new Lights()
    const [before] = lights.sunInCells
    lights.aim(1, -1)
    const [right, down, out] = lights.sunInCells
    expect(right).toBeGreaterThan(before)
    expect(down).toBeLessThan(0)
    expect(out).toBeGreaterThan(0)
    expect(Math.hypot(right, down, out)).toBeCloseTo(1)
  })
})

describe('detail', () => {
  /** Feeds frames of the same length for some seconds. Returns every level it went through. */
  function run(pace: Pace, frame: number, seconds: number): number[] {
    const levels = [pace.level]
    for (let time = 0; time < seconds * 1000; time += frame) if (pace.measure(frame)) levels.push(pace.level)
    return levels
  }

  it('stays as it is on a fast computer', () => {
    expect(run(new Pace(0), 16.7, 20)).toEqual([0])
  })

  it('goes down one level when the device is a bit slow, and stays there', () => {
    const pace = new Pace(0)
    expect(run(pace, 28, 2.2)).toEqual([0, 1])
    expect(run(pace, 16.7, 20)).toEqual([1])
  })

  it('goes down fast on a very slow device', () => {
    expect(run(new Pace(0), 80, 6)).toEqual([0, 3, 4])
    expect(run(new Pace(0), 40, 6)).toEqual([0, 2, 4])
  })

  it('forgives a short stumble', () => {
    const pace = new Pace(0)
    for (let i = 0; i < 6; i++) {
      run(pace, 34, 0.5)
      run(pace, 16.7, 2)
    }
    expect(pace.level).toBe(0)
  })

  it('gives a good phone all the detail', () => {
    expect(run(new Pace(1), 8.3, 6)).toEqual([1, 0])
  })

  it('does not go up when it is only acceptable', () => {
    expect(run(new Pace(1), 20, 10)).toEqual([1])
  })

  it('gives up the motion when nothing helps', () => {
    const pace = new Pace(LEVELS.length - 1)
    run(pace, 50, 4)
    expect(pace.isHopeless).toBe(false)
    run(pace, 400, 4)
    expect(pace.isHopeless).toBe(true)
  })

  it('forgets the time in the background', () => {
    const pace = new Pace(0)
    pace.measure(600)
    pace.measure(650)
    pace.restart()
    expect(run(pace, 16.7, 3)).toEqual([0])
  })
})

describe('phone in the hand', () => {
  it('starts at rest in any posture, and answers to small moves', () => {
    const hand = new HandTilt()
    expect(hand.read(55, 3, 0)).toEqual([0, expect.closeTo(0)])
    const [right, up] = hand.read(48, 10, 0)
    expect(right).toBeCloseTo(0.5, 1)
    expect(up).toBeCloseTo(0.5, 1)
    expect(hand.read(-90, 200, 0)).toEqual([1, 1])
  })

  it.each([
    [90, [1, 0]],
    [180, [0, 1]],
    [270, [-1, 0]],
  ])('knows that the screen is turned %i degrees', (angle, expected) => {
    const hand = new HandTilt()
    hand.read(0, 0, angle)
    expect(hand.read(40, 0, angle).map(Math.round).map(Math.abs)).toEqual(expected.map(Math.abs))
  })

  it('accepts a new posture after a while', () => {
    const hand = new HandTilt()
    hand.read(0, 0, 0)
    for (let i = 0; i < 1500; i++) hand.read(0, 12, 0)
    expect(hand.read(0, 12, 0)[0]).toBeCloseTo(0, 2)
  })

  it('ignores devices without a sensor', () => {
    const listeners: ((event: object) => void)[] = []
    vi.stubGlobal('window', { screen: {}, addEventListener: (_: string, listener: () => void) => listeners.push(listener) })
    const onTilt = vi.fn()
    followTilt(onTilt, new AbortController().signal)
    listeners[0]({ beta: null, gamma: null })
    expect(onTilt).not.toHaveBeenCalled()
    listeners[0]({ beta: 10, gamma: 10 })
    expect(onTilt).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})

describe('silhouette', () => {
  /** A gray backdrop with a dark square in the middle that touches the bottom. */
  const SIZE = 9
  const isPerson = (col: number, row: number) => col > 2 && col < 6 && row > 2
  const data = new Uint8ClampedArray(
    Array.from({ length: SIZE * SIZE }, (_, i) => (isPerson(i % SIZE, Math.floor(i / SIZE)) ? [40, 30, 20, 255] : [200, 200, 200, 255])).flat(),
  )
  const mask = findBackground({ data, width: SIZE, height: SIZE } as ImageData, { left: 0, right: 8, top: 0, bottom: 8 })

  it('separates the person from the backdrop', () => {
    expect(mask.reduce((sum, value) => sum + value, 0)).toBe(18)
    expect(mask[4 * SIZE + 4]).toBe(1)
    expect(mask[0]).toBe(0)
  })

  it('measures how far each point is from the outline, but not from the bottom', () => {
    const distance = distanceInside(mask, SIZE, SIZE)
    expect(distance[4 * SIZE + 3]).toBe(1)
    expect(distance[8 * SIZE + 4]).toBe(2)
    expect(distance[0]).toBe(0)
  })

  it('ignores what is under the photo', () => {
    const cut = Uint8Array.from(mask, (value, i) => (i < 7 * SIZE ? value : 0))
    expect(distanceInside(cut, SIZE, SIZE)[6 * SIZE + 4]).toBe(2)
  })

  it('measures the backdrop in a straight line, in every direction', () => {
    const distance = distanceOutside(mask, SIZE, SIZE)
    expect(distance[4 * SIZE + 4]).toBe(0)
    expect(distance[0 * SIZE + 4]).toBe(3)
    expect(distance[0]).toBeCloseTo(Math.hypot(3, 3))
    expect(distance[8]).toBeCloseTo(Math.hypot(3, 3))
  })
})

describe('engraving', () => {
  it('closes the rings and leaves the bands open', () => {
    const ring = ringPath({ petals: 5, radius: 100, depth: 20, twist: 0.5, echo: 0.2 })
    expect(ringPath({ petals: 5, radius: 100, depth: 20 })).not.toBe(ring)
    const [startX, startY] = ring.slice(1).split('Q')[0].split(' ')
    expect(ring.endsWith(`${startX} ${startY}`)).toBe(true)
    expect(bandPath({ length: 100, height: 20, wave: 40, knot: 50, strands: 3 }).match(/M/g)).toHaveLength(3)
  })
})
