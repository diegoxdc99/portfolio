// Drives a headless Chrome without libraries. Shared by the scripts that take pictures.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const PORT = 9333
const PLACES = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
]

async function connect() {
  for (let attempt = 0; attempt < 60; attempt++) {
    const pages = await fetch(`http://127.0.0.1:${PORT}/json`).then((response) => response.json(), () => [])
    const page = pages.find(({ type }) => type === 'page')
    if (page) {
      const socket = new WebSocket(page.webSocketDebuggerUrl)
      await new Promise((resolve, reject) => Object.assign(socket, { onopen: resolve, onerror: reject }))
      return socket
    }
    await sleep(250)
  }
  throw new Error('Chrome did not start')
}

function client(socket) {
  let last = 0
  const waiting = new Map()
  socket.onmessage = ({ data }) => {
    const { id, result, error } = JSON.parse(data)
    const call = waiting.get(id)
    if (!call) return
    waiting.delete(id)
    if (error) call.reject(new Error(error.message))
    else call.resolve(result)
  }
  return (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++last, { resolve, reject })
      socket.send(JSON.stringify({ id: last, method, params }))
    })
}

/** Opens Chrome, runs the work with a function that sends commands of its protocol, and closes it. */
export async function withChrome(work) {
  const path = PLACES.find((place) => place && existsSync(place))
  if (!path) throw new Error('Chrome not found. Set CHROME_PATH.')
  const profile = mkdtempSync(join(tmpdir(), 'portfolio-chrome-'))
  const chrome = spawn(
    path,
    ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--hide-scrollbars', 'about:blank'],
    { stdio: 'ignore' },
  )
  try {
    const send = client(await connect())
    await send('Page.enable')
    await work(send)
  } finally {
    chrome.kill()
    await new Promise((resolve) => (chrome.exitCode === null ? chrome.once('exit', resolve) : resolve()))
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
}
