// Takes the pictures that social networks show with a link to the page, one per language.
//   node scripts/og-images.mjs [url]     needs Chrome and the site running (pnpm start)
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { withChrome } from './chrome.mjs'

const SITE = process.argv[2] ?? 'http://localhost:3000'
const OUTPUT = join(import.meta.dirname, '../public')
/** Links and marks make no sense in a picture. */
const STYLE = `
  .journey-nav, .journey-rail, .beat-actions, .hero-hint { display: none !important }
  #home .beat-text { padding-bottom: 2.5rem; max-width: 34rem }
  #home .hero-name { font-size: 6.25rem }
  #home .hero-job { font-size: 1.75rem }
  #home .beat-body { max-width: 28rem; font-size: 1.125rem; line-height: 1.45 }`

await withChrome(async (send) => {
  const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true })).result.value
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
  // Without motion the wall is drawn at once, in its final place.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  for (const lang of ['es', 'en']) {
    await send('Page.navigate', { url: `${SITE}/${lang}` })
    for (let attempt = 0; (await run(`document.querySelector('.journey')?.dataset.wall`)) !== 'ready'; attempt++) {
      if (attempt > 60) throw new Error('The wall did not start')
      await sleep(250)
    }
    await run(`document.head.insertAdjacentHTML('beforeend', \`<style>${STYLE}</style>\`)`)
    await sleep(3000)
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 84 })
    writeFileSync(join(OUTPUT, `og-${lang}.jpg`), Buffer.from(data, 'base64'))
    console.log(`Made public/og-${lang}.jpg`)
  }
})
