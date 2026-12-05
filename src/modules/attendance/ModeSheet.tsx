import { useEffect, useRef } from 'react'
import { MODE_LABEL } from './texts'
import type { Mode, RosterRow } from './types'
import './attendance.css'

interface Props {
  row: RosterRow
  allowed: readonly Mode[]
  onPick: (mode: Mode | null) => void
  onClose: () => void
}

/** 현장/온라인/해제를 고르는 아래쪽 시트. */
export function ModeSheet({ row, allowed, onPick, onClose }: Props) {
  const first = useRef<HTMLButtonElement>(null)
  useEffect(() => first.current?.focus(), [])

  return (
    <div className="att-sheet-backdrop" onPointerDown={onClose}>
      <div
        className="att-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`${row.name} 출석 구분`}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <p className="att-sheet-title">{row.name}</p>
        {allowed.map((mode, i) => (
          <button
            key={mode}
            ref={i === 0 ? first : undefined}
            type="button"
            className="btn att-sheet-btn"
            aria-pressed={row.mode === mode}
            onClick={() => onPick(mode)}
          >
            {row.mode === mode ? '✓ ' : ''}
            {MODE_LABEL[mode]}
          </button>
        ))}
        <button type="button" className="btn att-sheet-btn" aria-pressed={row.mode === null} onClick={() => onPick(null)}>
          {row.mode === null ? '✓ ' : ''}해제(미입력)
        </button>
        <button type="button" className="btn att-sheet-close" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  )
}
