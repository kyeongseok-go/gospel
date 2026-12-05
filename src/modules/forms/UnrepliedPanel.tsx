import { useCallback, useState } from 'react'
import { errorMessage, fetchUnreplied, type UnrepliedDistrict } from './api'
import { CopyButton } from './CopyButton'
import { buildReplyReminder } from './eventRules'
import { usePolling } from './hooks'
import type { EventRow } from './types'

interface UnrepliedPanelProps {
  event: EventRow
  pollMs: number
}

/** 회신 받기 행사: 아직 회신하지 않은 교구 목록과 독촉 문구. */
export function UnrepliedPanel({ event, pollMs }: UnrepliedPanelProps) {
  const [rows, setRows] = useState<UnrepliedDistrict[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setRows(await fetchUnreplied(event.id))
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [event.id])
  usePolling(refresh, pollMs)

  const reminder = rows ? buildReplyReminder(event.title, rows.map((r) => r.district_name), event.deadline) : ''
  return (
    <section aria-labelledby="unreplied-heading">
      <h2 id="unreplied-heading" className="section-title">
        미회신 교구
      </h2>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {rows && rows.length === 0 && <p className="muted">모든 교구가 회신했어요.</p>}
      {rows && rows.length > 0 && (
        <>
          <ul className="unreplied-list">
            {rows.map((row) => (
              <li key={row.district_id}>{row.district_name}</li>
            ))}
          </ul>
          <p className="card reminder-text">{reminder}</p>
          <div className="inline-actions">
            <CopyButton text={reminder} label="독촉 문구 복사" />
          </div>
        </>
      )}
    </section>
  )
}
