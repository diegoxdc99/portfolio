/** Runs a task once the page has loaded and the browser is free. Returns a cancel function. */
export function whenIdle(task: () => void): () => void {
  let handle = 0
  const schedule = () => {
    // Safari has no requestIdleCallback.
    handle = window.requestIdleCallback
      ? window.requestIdleCallback(task, { timeout: 1500 })
      : window.setTimeout(task, 200)
  }
  if (document.readyState === 'complete') schedule()
  else window.addEventListener('load', schedule, { once: true })

  return () => {
    window.removeEventListener('load', schedule)
    if (window.cancelIdleCallback) window.cancelIdleCallback(handle)
    else window.clearTimeout(handle)
  }
}
