'use client'

import { useState, type MouseEvent } from 'react'
import { chargeResult } from '@/data/journey'
import type { Language } from '@/types'
import { useWall } from './WallProvider'

/** Every press reaches the wall, only the first one charges. */
export default function ChargeDemo({ lang, pay, reset }: { lang: Language; pay: string; reset: string }) {
  const { wall } = useWall()
  const [attempts, setAttempts] = useState(0)

  function handlePay(event: MouseEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    wall.current?.pay(box.right, box.top + box.height / 2)
    setAttempts((value) => value + 1)
  }

  function handleReset() {
    wall.current?.resetCharge()
    setAttempts(0)
  }

  return (
    <div className="beat-actions">
      <button type="button" onClick={handlePay} className="button journey-button">
        {pay}
      </button>
      <p role="status" className="tabular-nums">
        {chargeResult(attempts, lang)}
      </p>
      {attempts > 0 && (
        <button type="button" onClick={handleReset} className="text-link">
          {reset}
        </button>
      )}
    </div>
  )
}
