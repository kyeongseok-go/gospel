import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { recentSundays, seoulToday } from '../../core/week'
import { formatDateLabel } from '../attendance/texts'
import type { EventRow } from '../forms/types'
import { errorMessage } from '../forms/api'
import { fetchEventsOfUnit } from './api'
import { StudioGate } from './StudioGate'
import { TEMPLATES, buildStudioPath } from './templates'

const WEEKS = 8

function HomeBody({ unit }: { unit: string }) {
  const [params] = useSearchParams()
  const [events, setEvents] = useState<EventRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const sundays = useMemo(() => recentSundays(seoulToday(), WEEKS), [])
  const [pickedEvent, setPickedEvent] = useState(params.get('event') ?? '')
  const [sunday, setSunday] = useState(params.get('sunday') ?? sundays[0])

  useEffect(() => {
    let alive = true
    fetchEventsOfUnit(unit)
      .then((rows) => alive && setEvents(rows))
      .catch((err: unknown) => alive && setError(errorMessage(err)))
    return () => {
      alive = false
    }
  }, [unit])

  // 기본값은 가장 최근에 만든 행사(서버가 최신순으로 준다).
  const eventId = pickedEvent || events?.[0]?.id || ''

  return (
    <main className="page">
      <div className="page-head">
        <h1>이미지·내보내기</h1>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="std-pickers">
        <div className="field">
          <label htmlFor="std-event">행사</label>
          <select id="std-event" value={eventId} onChange={(e) => setPickedEvent(e.target.value)} disabled={!events?.length}>
            {events === null && <option value="">불러오는 중…</option>}
            {events?.length === 0 && <option value="">행사 없음</option>}
            {events?.map((event) => (
              <option key={event.id} value={event.id}>
                {event.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="std-week">주차 (일요일 기준)</label>
          <select id="std-week" value={sunday} onChange={(e) => setSunday(e.target.value)}>
            {sundays.map((d) => (
              <option key={d} value={d}>
                {formatDateLabel(d)} 주
              </option>
            ))}
          </select>
        </div>
      </div>
      <ul className="std-cards" aria-label="템플릿">
        {TEMPLATES.map((template) => {
          const blocked = template.needsEvent && !eventId
          const body = (
            <>
              <strong>{template.name}</strong>
              <span className="muted">{template.description}</span>
            </>
          )
          return (
            <li key={template.id}>
              {blocked ? (
                <div className="card std-card std-card-off" aria-disabled="true">
                  {body}
                  <span className="muted">행사를 먼저 만들어 주세요.</span>
                </div>
              ) : (
                <Link
                  className="card std-card"
                  to={buildStudioPath(template.id, {
                    unit,
                    event: template.needsEvent ? eventId : undefined,
                    sunday: template.needsWeek ? sunday : undefined,
                  })}
                >
                  {body}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </main>
  )
}

/** /studio?unit=<조직 단위 id> — 템플릿 5종 고르기. */
export function StudioHome() {
  return <StudioGate>{(unit) => <HomeBody unit={unit} />}</StudioGate>
}
