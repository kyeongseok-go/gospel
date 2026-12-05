import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AdminGate } from './AdminGate'
import { anonymizeExpired, errorMessage, fetchEventsOfUnit } from './api'
import { kindLabel, retentionText } from './eventRules'
import { useCan } from './hooks'
import type { EventRow } from './types'

function formatDate(iso: string | null): string {
  if (!iso) return '마감 없음'
  const d = new Date(iso)
  return `마감 ${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function AdminHomeBody({ unitId }: { unitId: string }) {
  const [events, setEvents] = useState<EventRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const canManage = useCan('forms.manage', unitId)
  const [cleanup, setCleanup] = useState<{ busy: boolean; message: string | null; failed: boolean }>({ busy: false, message: null, failed: false })

  async function cleanExpired() {
    const ok = window.confirm('보유기간(행사 종료 후 1년)이 지난 신청의 이름·응답을 지우고 인원 집계만 남깁니다. 되돌릴 수 없어요. 진행할까요?')
    if (!ok) return
    setCleanup({ busy: true, message: null, failed: false })
    try {
      const count = await anonymizeExpired(unitId)
      setCleanup({ busy: false, message: `${count}건 정리했어요`, failed: false })
    } catch (err) {
      setCleanup({ busy: false, message: errorMessage(err), failed: true })
    }
  }

  useEffect(() => {
    let alive = true
    fetchEventsOfUnit(unitId)
      .then((rows) => {
        if (alive) setEvents(rows)
      })
      .catch((err) => {
        if (alive) setError(errorMessage(err))
      })
    return () => {
      alive = false
    }
  }, [unitId])

  return (
    <main className="page">
      <div className="page-head">
        <h1>관리자</h1>
        {canManage && (
          <Link className="btn btn-primary link-btn" to={`/admin/events/new?unit=${unitId}`}>
            새 행사
          </Link>
        )}
      </div>
      <p>
        <Link to={`/admin/attendance?unit=${unitId}`}>출석 주간 표</Link>
        {' · '}
        <Link to={`/studio?unit=${unitId}`}>이미지·내보내기</Link>
        {' · '}
        <Link to={`/admin/core?unit=${unitId}`}>명단·링크·조직 관리</Link>
      </p>
      <h2 className="section-title">행사</h2>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {events === null && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {events?.length === 0 && <p className="muted">아직 만든 행사가 없어요.</p>}
      <ul className="event-list" aria-label="행사 목록">
        {events?.map((event) => (
          <li key={event.id}>
            <Link className="card event-link" to={`/admin/events/${event.id}?unit=${unitId}`}>
              <strong>
                {event.title} <span className={event.kind === 'reply' ? 'badge badge-warn' : 'badge'}>{kindLabel(event.kind)}</span>
              </strong>
              <span className="muted">
                {formatDate(event.deadline)}
                {event.capacity !== null && ` · 정원 ${event.capacity}명`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {canManage && (
        <section aria-labelledby="retention-heading">
          <h2 id="retention-heading" className="section-title">
            개인정보 정리
          </h2>
          <p className="muted">{retentionText()}</p>
          <button type="button" className="btn" disabled={cleanup.busy} onClick={() => void cleanExpired()}>
            보유기간 지난 신청 정리
          </button>
          {cleanup.message && (
            <p role={cleanup.failed ? 'alert' : 'status'} className={cleanup.failed ? 'error' : 'ok-text'}>
              {cleanup.message}
            </p>
          )}
        </section>
      )}
    </main>
  )
}

/** /admin?unit=<조직 단위 id> — 관리자 홈. */
export function AdminHome() {
  const [params] = useSearchParams()
  const unitId = params.get('unit')
  return (
    <AdminGate>
      {unitId ? (
        <AdminHomeBody unitId={unitId} />
      ) : (
        <main className="page">
          <p role="alert" className="error">
            어느 조직의 관리 화면인지 알 수 없어요. 홈에서 다시 들어와 주세요.
          </p>
        </main>
      )}
    </AdminGate>
  )
}
