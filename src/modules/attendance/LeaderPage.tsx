import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addVisitor, fetchRoster, fetchUnitStatus, setAbsenceReason, submitCell } from './api'
import { attendanceOutbox } from './attendanceOutbox'
import { Gate } from './Gate'
import { ModeSheet } from './ModeSheet'
import { waitingCount } from './queue'
import { applyPending, nextTapMode, tallyRoster, withMode } from './roster'
import { RosterItem } from './RosterItem'
import { ServicePicker } from './ServicePicker'
import { formatSeoulTime } from './texts'
import type { Mode, RosterRow } from './types'
import { useServiceChoice } from './useServiceChoice'
import { VisitorForm } from './VisitorForm'
import './attendance.css'

const NOTE_MAX = 500
const DEFAULT_MODES: readonly Mode[] = ['onsite']

interface CellData {
  session: string
  rows: RosterRow[]
  cellName: string
  parentName: string | null
  submittedAt: string | null
  edited: boolean
  note: string
}

const toMessage = (e: unknown): string => (e instanceof Error ? e.message : '알 수 없는 오류가 났어요.')

async function loadCell(unit: string, session: string): Promise<CellData> {
  const [roster, status] = await Promise.all([fetchRoster(unit, session), fetchUnitStatus(unit, session)])
  const mine = status.find((s) => s.cell_id === unit)
  return {
    session,
    rows: applyPending(roster, attendanceOutbox.getSnapshot().items, session),
    cellName: mine?.cell_name ?? '구역',
    parentName: mine?.parent_name ?? null,
    submittedAt: mine?.submitted_at ?? null,
    edited: mine?.edited ?? false,
    note: mine?.note ?? '',
  }
}

export function LeaderPage() {
  return <Gate title="구역 출석">{(unit) => <LeaderBody unit={unit} />}</Gate>
}

function LeaderBody({ unit }: { unit: string }) {
  const [params] = useSearchParams()
  const choice = useServiceChoice({ serviceId: params.get('service'), date: params.get('date') })
  const { sessionId, readOnly, type } = choice
  const [data, setData] = useState<CellData | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sheetFor, setSheetFor] = useState<string | null>(null)
  // 서버 명단에는 사유가 없어서, 이 화면에서 적은 사유만 회차별로 기억해 보여 준다.
  const [reasons, setReasons] = useState<Readonly<Record<string, string>>>({})
  const queue = useSyncExternalStore(attendanceOutbox.subscribe, attendanceOutbox.getSnapshot)

  // 재시도 큐 가동: 시작 시 남은 것을 보내고, 'online' 이벤트와 5초마다 다시 보낸다.
  useEffect(() => attendanceOutbox.start(), [])

  useEffect(() => {
    if (!sessionId) return
    let alive = true
    loadCell(unit, sessionId)
      .then((loaded) => {
        if (!alive) return
        setData(loaded)
        setNote(loaded.note)
        setError(null)
      })
      .catch((e: unknown) => alive && setError(toMessage(e)))
    return () => {
      alive = false
    }
  }, [unit, sessionId])

  // 서버가 거절한 탭(예: 6주 지남)이 있으면 서버 값으로 되돌린다.
  const refresh = useCallback(async () => {
    if (!sessionId) return
    try {
      const loaded = await loadCell(unit, sessionId)
      setData((current) => (current ? { ...loaded, note: current.note } : loaded))
    } catch (e) {
      setError(toMessage(e))
    }
  }, [unit, sessionId])
  useEffect(
    () =>
      attendanceOutbox.onReject((_item, message) => {
        setError(message)
        void refresh()
      }),
    [refresh],
  )

  const current = data && data.session === sessionId ? data : null
  const allowed = type?.allowed_modes ?? DEFAULT_MODES
  const tally = tallyRoster(current?.rows ?? [])
  const waiting = waitingCount(queue)
  const sheetRow = current?.rows.find((r) => r.person_id === sheetFor) ?? null

  function setMode(personId: string, mode: Mode | null) {
    if (!current || readOnly) return
    setData((prev) =>
      prev && prev.session === current.session
        ? { ...prev, rows: withMode(prev.rows, personId, mode), edited: prev.submittedAt ? true : prev.edited }
        : prev,
    )
    attendanceOutbox.enqueue({ session: current.session, person: personId, mode })
  }

  const reasonKey = (personId: string) => `${sessionId}|${personId}`

  async function saveReason(personId: string, reason: string) {
    if (!current) return
    await setAbsenceReason(current.session, personId, reason)
    setReasons((prev) => ({ ...prev, [reasonKey(personId)]: reason }))
  }

  async function addNewcomer(name: string) {
    await addVisitor(unit, name)
    await refresh()
  }

  async function submit() {
    if (!current) return
    setBusy(true)
    setError(null)
    try {
      await attendanceOutbox.flush()
      const unsent = attendanceOutbox.getSnapshot().items.some((i) => i.session === current.session)
      if (unsent) throw new Error('아직 전송되지 않은 출석이 있어요. 연결되면 자동으로 보낸 뒤 다시 제출해 주세요.')
      await submitCell(current.session, unit, note)
      setData((latest) =>
        latest && latest.session === current.session
          ? { ...latest, submittedAt: new Date().toISOString(), edited: false }
          : latest,
      )
    } catch (e) {
      setError(toMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const title = current ? `${current.parentName ? `${current.parentName} ` : ''}${current.cellName}` : '구역 출석'
  const loading = !current && !choice.error && !error

  return (
    <main className="page att-page">
      <div className="page-head">
        <h1>{title}</h1>
      </div>
      <ServicePicker choice={choice} />
      {(choice.error || error) && (
        <p className="error" role="alert">
          {choice.error ?? error}
        </p>
      )}
      {readOnly && choice.date && (
        <p className="muted" role="status">
          6주가 지난 회차라 볼 수만 있어요.
        </p>
      )}
      {loading && (
        <p className="muted" role="status">
          명단을 불러오는 중…
        </p>
      )}
      {current && current.rows.length === 0 && <p className="muted">이 구역에 등록된 사람이 없어요.</p>}
      {current && current.rows.length > 0 && (
        <ul className="att-list" aria-label="출석 명단">
          {current.rows.map((row) => (
            <RosterItem
              key={row.person_id}
              row={row}
              readOnly={readOnly}
              reason={reasons[reasonKey(row.person_id)] ?? row.reason ?? undefined}
              onToggle={() => setMode(row.person_id, nextTapMode(row.mode, allowed))}
              onOpenSheet={() => setSheetFor(row.person_id)}
            />
          ))}
        </ul>
      )}
      {current && <VisitorForm onAdd={addNewcomer} />}
      {current && (
        <div className="field att-note">
          <label htmlFor="att-note">특이사항 (선택)</label>
          <textarea
            id="att-note"
            aria-describedby="att-note-hint"
            rows={3}
            maxLength={NOTE_MAX}
            value={note}
            disabled={readOnly}
            onChange={(e) => setNote(e.target.value)}
          />
          <span id="att-note-hint" className="muted att-hint">
            연락처는 적지 마세요.
          </span>
          <span className="muted att-counter">
            {note.length}/{NOTE_MAX}
          </span>
        </div>
      )}
      {sheetRow && (
        <ModeSheet
          row={sheetRow}
          allowed={allowed}
          reason={reasons[reasonKey(sheetRow.person_id)] ?? sheetRow.reason ?? undefined}
          onSaveReason={readOnly ? undefined : (reason) => saveReason(sheetRow.person_id, reason)}
          onPick={(mode) => {
            setMode(sheetRow.person_id, mode)
            setSheetFor(null)
          }}
          onClose={() => setSheetFor(null)}
        />
      )}
      <div className="att-bar">
        <div className="att-bar-inner">
          <div className="att-bar-info">
            <p className="att-count" aria-live="polite">
              {`현장 ${tally.onsite} · 온라인 ${tally.online} · 미입력 ${tally.unmarked}`}
            </p>
            <p className="att-sub">
              {current?.submittedAt && (
                <span className="badge badge-ok">{`제출됨 ${formatSeoulTime(current.submittedAt)}`}</span>
              )}
              {current?.submittedAt && current.edited && <span className="badge badge-warn">수정됨</span>}
              {waiting > 0 && (
                <span className="badge badge-warn" role="status">
                  {`전송 대기 ${waiting}건`}
                </span>
              )}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary att-submit"
            disabled={!current || readOnly || busy}
            aria-busy={busy}
            onClick={() => void submit()}
          >
            제출
          </button>
        </div>
      </div>
    </main>
  )
}
