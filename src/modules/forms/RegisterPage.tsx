import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { errorMessage, fetchClosedOptions, fetchDistricts, fetchEvent } from './api'
import type { FullOptionMap } from './optionCapacity'
import { formatSchedule, isPastDeadline } from './eventRules'
import { RegisterForm } from './RegisterForm'
import { loadStoredToken } from './storage'
import type { District, EventRow } from './types'

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; event: EventRow; districts: District[]; loadedAt: number; closedOptions: FullOptionMap }

function formatDeadline(iso: string): string {
  const d = new Date(iso)
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** /e/:eventId — 로그인 없이 쓰는 신청 화면. */
export function RegisterPage() {
  const { eventId = '' } = useParams()
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const storedToken = loadStoredToken(eventId)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const event = await fetchEvent(eventId)
        if (!event) throw new Error('행사를 찾을 수 없어요. 링크를 다시 확인해 주세요')
        const [districts, closedOptions] = await Promise.all([fetchDistricts(event.org_unit_id), fetchClosedOptions(event)])
        if (alive) setState({ kind: 'ready', event, districts, loadedAt: Date.now(), closedOptions })
      } catch (err) {
        if (alive) setState({ kind: 'error', message: errorMessage(err) })
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [eventId])

  if (state.kind === 'loading') {
    return (
      <main className="page">
        <p className="muted" role="status">
          불러오는 중…
        </p>
      </main>
    )
  }
  if (state.kind === 'error') {
    return (
      <main className="page">
        <p role="alert" className="error">
          {state.message}
        </p>
      </main>
    )
  }

  const { event, districts, loadedAt, closedOptions } = state
  const closed = isPastDeadline(event, loadedAt)
  const schedule = formatSchedule(event.starts_at, event.place)
  return (
    <main className="page">
      <div className="page-head">
        <h1>{event.title}</h1>
      </div>
      {schedule && <p className="event-schedule">{schedule}</p>}
      {event.description && <p className="event-description">{event.description}</p>}
      {event.deadline && !closed && <p className="muted">신청 마감 {formatDeadline(event.deadline)}</p>}
      {storedToken && !closed && (
        <p className="card notice">
          이미 신청했어요 — <Link to={`/r/${storedToken}`}>수정하기</Link>
        </p>
      )}
      {closed ? (
        <p role="alert" className="error">
          신청이 마감됐어요. 이미 신청했다면 받은 수정 링크로 확인할 수 있어요.
        </p>
      ) : (
        <RegisterForm event={event} districts={districts} closedOptions={closedOptions} />
      )}
    </main>
  )
}
