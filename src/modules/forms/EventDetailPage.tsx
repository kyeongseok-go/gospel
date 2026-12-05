import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AdminGate } from './AdminGate'
import { AssignSection } from './assign/AssignSection'
import { errorMessage, fetchEvent, fetchRegistrations, fetchSummary } from './api'
import { EventEditor } from './EventEditor'
import { useCan, usePolling } from './hooks'
import { EventFlagsPanel } from './EventFlagsPanel'
import { RegistrationsPanel } from './RegistrationsPanel'
import { ShareLinks } from './ShareLinks'
import { SummaryTables } from './SummaryTables'
import { UnansweredPanel } from './UnansweredPanel'
import { UnrepliedPanel } from './UnrepliedPanel'
import { UnregisteredPanel } from './UnregisteredPanel'
import { formatAsOf } from './summary'
import type { EventRow, EventSummary, RegistrationRow } from './types'

/** 신청 직후 5초 안에 보이도록 4초마다 다시 불러온다. */
const ADMIN_POLL_MS = 4_000

function Body({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventRow | null>(null)
  const [summary, setSummary] = useState<EventSummary | null>(null)
  const [rows, setRows] = useState<RegistrationRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const canManage = useCan('forms.manage', event?.org_unit_id ?? null)

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let alive = true
    fetchEvent(eventId)
      .then((row) => {
        if (!alive) return
        if (row) setEvent(row)
        else setError('행사를 찾을 수 없어요')
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err))
      })
    return () => {
      alive = false
    }
  }, [eventId, reloadKey])

  const refresh = useCallback(async () => {
    try {
      const [nextSummary, nextRows] = await Promise.all([fetchSummary(eventId), fetchRegistrations(eventId)])
      setSummary(nextSummary)
      setRows(nextRows)
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [eventId])
  usePolling(refresh, ADMIN_POLL_MS)

  const unitId = event?.org_unit_id ?? ''
  return (
    <main className="page">
      <div className="page-head">
        <h1>{event?.title ?? '행사'}</h1>
        {unitId && <Link to={`/admin?unit=${unitId}`}>목록으로</Link>}
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {summary && event ? (
        <>
          <p className="muted">{formatAsOf(summary.asOf)} · 4초마다 자동 갱신</p>
          <SummaryTables summary={summary} questions={event.questions} optionsHeading="선택지별 인원 (호차별 탑승 수요)" />
          <RegistrationsPanel
            event={event}
            rows={rows}
            districts={summary.byDistrict.map((d) => ({ id: d.districtId, name: d.name }))}
            canManage={canManage}
            onChanged={refresh}
          />
          <AssignSection eventId={eventId} rows={rows} districtOrder={summary.byDistrict.map((d) => d.districtId)} canManage={canManage} />
          <UnansweredPanel questions={event.questions} rows={rows} />
          {event.kind === 'reply' && <UnrepliedPanel event={event} pollMs={ADMIN_POLL_MS} />}
          <UnregisteredPanel eventId={eventId} districts={summary.byDistrict} pollMs={ADMIN_POLL_MS} />
          <ShareLinks eventId={eventId} unitId={event.org_unit_id} />
          {canManage && (
            <EventFlagsPanel
              event={event}
              onChanged={() => setReloadKey((n) => n + 1)}
              onArchived={() => navigate(`/admin?unit=${event.org_unit_id}`)}
            />
          )}
        </>
      ) : (
        !error && (
          <p className="muted" role="status">
            불러오는 중…
          </p>
        )
      )}
      {event && canManage && (
        <details className="card editor-details">
          <summary>행사 정보 고치기</summary>
          <EventEditor
            key={event.id}
            unitId={event.org_unit_id}
            event={event}
            onSaved={() => {
              setReloadKey((n) => n + 1)
              void refresh()
            }}
          />
        </details>
      )}
    </main>
  )
}

/** /admin/events/:eventId — 행사 현황과 편집. */
export function EventDetailPage() {
  const { eventId = '' } = useParams()
  return (
    <AdminGate>
      <Body eventId={eventId} />
    </AdminGate>
  )
}
