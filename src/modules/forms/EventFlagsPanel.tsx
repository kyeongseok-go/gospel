import { useState } from 'react'
import { errorMessage, setEventFlags } from './api'
import type { EventRow } from './types'

interface EventFlagsPanelProps {
  event: EventRow
  /** 현황판 링크를 켜거나 껐다. 행사를 다시 불러온다. */
  onChanged: () => void
  /** 행사를 보관했다. 더 이상 이 화면에서 못 읽으니 목록으로 돌아간다. */
  onArchived: () => void
}

/** 집계 전용 링크 켜기·끄기, 행사 보관. */
export function EventFlagsPanel({ event, onChanged, onArchived }: EventFlagsPanelProps) {
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const summaryOn = event.public_summary ?? true

  async function run(flags: { publicSummary: boolean | null; archived: boolean | null }, after: () => void) {
    setBusy(true)
    setError(null)
    try {
      await setEventFlags(event.id, flags)
      after()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <section aria-labelledby="flags-heading" className="card">
      <h2 id="flags-heading" className="section-title flags-title">
        현황판 · 보관
      </h2>
      <p>
        집계 전용 링크는 지금 <strong>{summaryOn ? '켜져 있어요' : '꺼져 있어요'}</strong>. {summaryOn ? '링크를 아는 누구나 인원 집계를 볼 수 있어요.' : '링크로는 집계를 볼 수 없고, 운영진만 이 화면에서 볼 수 있어요.'}
      </p>
      <div className="inline-actions">
        <button type="button" className="btn" disabled={busy} onClick={() => void run({ publicSummary: !summaryOn, archived: null }, onChanged)}>
          {summaryOn ? '집계 링크 끄기' : '집계 링크 켜기'}
        </button>
        {!confirming ? (
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => setConfirming(true)}>
            행사 보관
          </button>
        ) : (
          <>
            <span>보관하면 신청 링크와 이 화면이 닫혀요. 정말 보관할까요?</span>
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void run({ publicSummary: null, archived: true }, onArchived)}>
              보관하기
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              그만두기
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  )
}
