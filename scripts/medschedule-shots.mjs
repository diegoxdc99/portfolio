// Takes the MedSchedule screenshots of the quick version, with made up data and a fixed clock.
//   node scripts/medschedule-shots.mjs [url]     needs Chrome and MedSchedule running (pnpm dev)
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { withChrome } from './chrome.mjs'

const APP = process.argv[2] ?? 'http://localhost:5173'
const OUTPUT = join(import.meta.dirname, '../public/medschedule')
const NOW = '2026-12-22T14:20:00'
const HOUR = 3_600_000
const VIEWS = {
  desktop: { width: 1280, height: 850, deviceScaleFactor: 1.5, mobile: false },
  phone: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true },
}
const MEDICATIONS = {
  es: ['Amoxicilina 500 mg', 'Ibuprofeno 400 mg', 'Vitamina D'],
  en: ['Amoxicillin 500 mg', 'Ibuprofen 400 mg', 'Vitamin D'],
}
/** First dose, hours between doses and number of doses. */
const PLANS = [
  ['2026-12-22T08:00:00', 8, 21],
  ['2026-12-22T06:00:00', 6, 12],
  ['2026-12-22T09:00:00', 24, 30],
]

function schedule(lang) {
  const now = new Date(NOW).getTime()
  const medications = PLANS.map(([start, intervalHours, count], index) => ({
    id: `med-${index + 1}`,
    name: MEDICATIONS[lang][index],
    startDate: start.slice(0, 10),
    startTime: start.slice(11, 16),
    intervalHours,
    durationType: 'quantity',
    durationValue: count,
    doses: Array.from({ length: count }, (_, i) => {
      const time = new Date(start).getTime() + i * intervalHours * HOUR
      return { id: `dose-${i + 1}`, number: i + 1, dateTime: new Date(time).toISOString(), taken: time < now }
    }),
  }))
  return JSON.stringify({ state: { patientName: 'Ana Ruiz', medications }, version: 2 })
}

/** Runs before the app: fills its storage and stops the clock. */
function prepare(lang) {
  const items = {
    'medschedule-schedule': schedule(lang),
    'medschedule-lang': lang,
    'medschedule-theme': 'dark',
    'medschedule-use24h': 'false',
  }
  return `
    for (const [key, value] of Object.entries(${JSON.stringify(items)})) localStorage.setItem(key, value)
    const RealDate = Date
    const now = new RealDate('${NOW}').getTime()
    window.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [now])) }
      static now() { return now }
    }`
}

await withChrome(async (send) => {
  for (const lang of ['es', 'en']) {
    const { identifier } = await send('Page.addScriptToEvaluateOnNewDocument', { source: prepare(lang) })
    for (const [name, view] of Object.entries(VIEWS)) {
      await send('Emulation.setDeviceMetricsOverride', view)
      await send('Page.navigate', { url: APP })
      await sleep(3000)
      await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => 1)', awaitPromise: true })
      const { data } = await send('Page.captureScreenshot', { format: 'webp', quality: 86 })
      const file = join(OUTPUT, `${name}-${lang}.webp`)
      writeFileSync(file, Buffer.from(data, 'base64'))
      console.log(`Made ${file}`)
    }
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier })
  }
})
