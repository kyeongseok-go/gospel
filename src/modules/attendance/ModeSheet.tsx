import { useEffect, useRef, useState } from 'react'
import { MODE_LABEL } from './texts'
import type { Mode, RosterRow } from './types'
import './attendance.css'

export const REASON_MAX = 100

interface Props {
  row: RosterRow
  allowed: readonly Mode[]
  /** 이 화면에서 이미 적은 사유(있으면 입력칸에 채운다). */
  reason?: string
  /** 있으면 미입력(결석) 사람에게 사유 칸을 보여 준다. 실패하면 던진다. */
  onSaveReason?: (reason: string) => Promise<void>
  onPick: (mode: Mode | null) => void
  onClose: () => void
}

/** 현장/온라인/해제를 고르는 아래쪽 시트. 미입력이면 결석 사유(선택)도 적을 수 있다. */
export function ModeSheet({ row, allowed, reason = '', onSaveReason, onPick, onClose }: Props) {
  const first = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState(reason)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  useEffect(() => first.current?.focus(), [])

  async function saveReason() {
    if (!onSaveReason) return
    setSaving(true)
    setFailure(null)
    try {
      await onSaveReason(draft.trim())
      onClose()
    } catch (e) {
      setFailure(e instanceof Error ? e.message : '사유를 저장하지 못했어요.')
    } finally {
      setSaving(false)
    }
  }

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
        {row.mode === null && onSaveReason && (
          <div className="field att-reason">
            <label htmlFor="att-reason">결석 사유 (선택)</label>
            <div className="att-reason-row">
              <input
                id="att-reason"
                type="text"
                maxLength={REASON_MAX}
                autoComplete="off"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="button" className="btn" disabled={saving} aria-busy={saving} onClick={() => void saveReason()}>
                사유 저장
              </button>
            </div>
            <span className="muted att-counter">
              {draft.length}/{REASON_MAX}
            </span>
            {failure && (
              <p className="error" role="alert">
                {failure}
              </p>
            )}
          </div>
        )}
        <button type="button" className="btn att-sheet-close" onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  )
}
