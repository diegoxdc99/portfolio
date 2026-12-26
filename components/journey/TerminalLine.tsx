'use client'

import { useState } from 'react'

interface TerminalLineProps {
  text: string
  command: string
  copied: string
}

/** The CV also answers to a terminal. The button copies the command. */
export default function TerminalLine({ text, command, copied }: TerminalLineProps) {
  const [isCopied, setIsCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(command)
    setIsCopied(true)
    window.setTimeout(() => setIsCopied(false), 1600)
  }

  return (
    <p className="terminal-line">
      {text}
      <button type="button" onClick={handleCopy}>
        <code>{command}</code>
        <span role="status">{isCopied && copied}</span>
      </button>
    </p>
  )
}
