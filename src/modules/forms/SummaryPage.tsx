import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { errorMessage, fetchEvent, fetchSummary } from './api'
import { usePolling } from './hooks'
import { SummaryTables } from './SummaryTables'
import { formatAsOf, summaryErrorText } from './summary'
import type { EventRow, EventSummary } from './types'

const SUMMARY_POLL_MS = 15_000

/** /s/:eventId — 이름 없는 집계 전용 현황판. 15초마다 저절로 갱신된다. */
export function SummaryPage() {
  const { eventId = '' } = useParams()
  const [event, setEvent] = useState<EventRow | null>(null)
  const [summary, setSummary] = useState<EventSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    fetchEvent(eventId)
      .then((row) => {
        if (!alive) return
        if (row) setEvent(row)
        else setError('행사를 찾을 수 없어요. 링크를 다시 확인해 주세요')
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err))
      })
    return () => {
      alive = false
    }
  }, [eventId])

  const refresh = useCallback(async () => {
    try {
      setSummary(await fetchSummary(eventId))
      setError(null)
    } catch (err) {
      setError(summaryErrorText(errorMessage(err)))
    }
  }, [eventId])
  usePolling(refresh, SUMMARY_POLL_MS)

  return (
    <main className="page">
      <div className="page-head">
        <h1>{summary?.title ?? event?.title ?? '신청 현황'}</h1>
        {summary && <span className="muted">{formatAsOf(summary.asOf)}</span>}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {summary ? (
        <SummaryTables summary={summary} questions={event?.questions ?? []} />
      ) : (
        !error && (
          <p className="muted" role="status">
            불러오는 중…
          </p>
        )
      )}
    </main>
  )
}
