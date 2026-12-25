// Prints the CV page to the PDF files that visitors download.
//   pnpm cv                             build the site and make both files
//   node scripts/cv-pdf.mjs --check     fail if the content changed after the files were made
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { promisify } from 'node:util'

const ROOT = join(import.meta.dirname, '..')
const STAMP = join(ROOT, 'scripts/cv-pdf.sha256')
const PORT = 4173
const SOURCES = [
  'app/[[]lang[]]/cv/page.tsx',
  'app/cv.css',
  'components/cv/*.tsx',
  'data/{copy,portfolio}.ts',
  'lib/{dates,stack}.ts',
  'public/avatar.jpg',
]
const CHROMES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]

function fingerprint() {
  const files = globSync(SOURCES, { cwd: ROOT }).sort()
  const hash = createHash('sha256')
  for (const file of files) hash.update(file).update(readFileSync(join(ROOT, file)))
  return hash.digest('hex')
}

async function waitFor(url) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const response = await fetch(url).catch(() => null)
    if (response?.ok) return response.text()
    await sleep(500)
  }
  throw new Error(`No answer from ${url}`)
}

async function print(chrome, lang) {
  const url = `http://localhost:${PORT}/${lang}/cv`
  const file = (await waitFor(url)).match(/href="(\/[^"]+\.pdf)"/)?.[1]
  if (!file) throw new Error(`${url} has no link to a PDF`)
  const output = join(ROOT, 'public', file)
  await promisify(execFile)(chrome, [
    '--headless=new',
    '--no-pdf-header-footer',
    '--virtual-time-budget=10000',
    `--print-to-pdf=${output}`,
    url,
  ])
  console.log(`Made public${file}`)
}

if (process.argv.includes('--check')) {
  const isFresh = existsSync(STAMP) && readFileSync(STAMP, 'utf8').trim() === fingerprint()
  if (!isFresh) {
    console.error('The CV changed after its PDF files were made. Run "pnpm cv" and commit the result.')
    process.exit(1)
  }
} else {
  const chrome = CHROMES.find((path) => path && existsSync(path))
  if (!chrome) throw new Error('Chrome not found. Set CHROME_PATH.')
  const next = join(ROOT, 'node_modules/next/dist/bin/next')
  const server = spawn(process.execPath, [next, 'start', '-p', String(PORT)], { cwd: ROOT, stdio: 'ignore' })
  try {
    for (const lang of ['es', 'en']) await print(chrome, lang)
    writeFileSync(STAMP, `${fingerprint()}\n`)
  } finally {
    server.kill()
  }
}
