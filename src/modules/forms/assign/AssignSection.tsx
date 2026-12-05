import { useCallback, useEffect, useMemo, useState } from 'react'
import { errorMessage } from '../api'
import type { RegistrationRow } from '../types'
import { fetchGroups, saveAssignments, saveGroups } from './api'
import { bundleLoads, bundlesFromRows, changedAssignments, kindsOfRows, parseBundleNames, splitEvenly } from './assign'
import { AssignPeopleList } from './AssignPeopleList'
import type { Assignment, GroupRow, Person } from './types'
import './assign.css'

const DEFAULT_KIND = '차량'

interface AssignSectionProps {
  eventId: string
  rows: readonly RegistrationRow[]
  /** 교구 id 를 보여 줄 순서(교구 순 이어 붙이기 기준). */
  districtOrder: readonly string[]
  canManage: boolean
}

function toPeople(rows: readonly RegistrationRow[], districtOrder: readonly string[]): Person[] {
  const rank = new Map(districtOrder.map((id, i) => [id, i]))
  return rows
    .filter((r) => r.status === 'registered')
    .map((r) => ({ id: r.id, name: r.name, districtName: r.district_name, districtRank: rank.get(r.district_id) ?? districtOrder.length }))
    .sort((a, b) => a.districtRank - b.districtRank || a.name.localeCompare(b.name, 'ko'))
}

/** 행사 상세의 "배정" 섹션: 묶음(차량·조·방) 편집, 사람별 수동 배정, 균등 나누기. */
export function AssignSection({ eventId, rows, districtOrder, canManage }: AssignSectionProps) {
  const [kind, setKind] = useState(DEFAULT_KIND)
  const [groupRows, setGroupRows] = useState<GroupRow[]>([])
  const [namesText, setNamesText] = useState('')
  const [capacityText, setCapacityText] = useState('')
  const [overrides, setOverrides] = useState<Assignment>({})
  const [redoAll, setRedoAll] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const trimmedKind = kind.trim()
  const people = useMemo(() => toPeople(rows, districtOrder), [rows, districtOrder])
  const saved = useMemo(() => bundlesFromRows(groupRows, trimmedKind), [groupRows, trimmedKind])
  const assignment: Assignment = useMemo(() => ({ ...saved.assignment, ...overrides }), [saved, overrides])
  const changes = useMemo(() => changedAssignments(saved.assignment, assignment), [saved, assignment])
  const loads = useMemo(() => bundleLoads(saved.bundles, assignment), [saved, assignment])
  const overLoads = loads.filter((l) => l.over)
  const unassigned = people.filter((p) => (assignment[p.id] ?? null) === null).length

  const reload = useCallback(async () => {
    try {
      setGroupRows(await fetchGroups(eventId))
    } catch (err) {
      setError(errorMessage(err))
    }
  }, [eventId])
  useEffect(() => {
    let alive = true
    fetchGroups(eventId)
      .then((next) => alive && setGroupRows(next))
      .catch((err) => alive && setError(errorMessage(err)))
    return () => {
      alive = false
    }
  }, [eventId])

  // 종류를 바꾸거나 저장본이 바뀌면 입력칸을 저장본으로 맞춘다(렌더 중 동기화).
  const savedKey = JSON.stringify([trimmedKind, saved.bundles])
  const [syncedKey, setSyncedKey] = useState<string | null>(null)
  if (syncedKey !== savedKey) {
    setSyncedKey(savedKey)
    setNamesText(saved.bundles.map((b) => b.name).join('\n'))
    setCapacityText(saved.bundles[0]?.capacity?.toString() ?? '')
    setOverrides({})
  }

  async function run(job: () => Promise<string>) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      setNotice(await job())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const onSaveBundles = () =>
    run(async () => {
      const names = parseBundleNames(namesText)
      const capacity = capacityText.trim() === '' ? null : Number(capacityText)
      if (trimmedKind === '') throw new Error('종류를 적어 주세요')
      if (names.length === 0) throw new Error('묶음 이름을 한 줄에 하나씩 적어 주세요')
      if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1)) throw new Error('정원은 1 이상의 정수로 적어 주세요')
      const hasAssigned = Object.keys(saved.assignment).length > 0
      if (hasAssigned && !window.confirm(`${trimmedKind} 묶음을 다시 저장하면 지금 배정이 모두 지워져요. 계속할까요?`)) return '취소했어요'
      await saveGroups(eventId, trimmedKind, names, capacity)
      await reload()
      return `${trimmedKind} 묶음 ${names.length}개를 저장했어요`
    })

  const onSaveAssignments = () =>
    run(async () => {
      await saveAssignments(eventId, trimmedKind, changes)
      await reload()
      return `${changes.length}명의 배정을 저장했어요`
    })

  function onSplit() {
    setError(null)
    const input = people.map((p) => ({ ...p, groupId: assignment[p.id] ?? null }))
    const result = splitEvenly(input, saved.bundles, { keepExisting: !redoAll })
    setOverrides(Object.fromEntries(Object.entries(result.assignment).filter(([id, g]) => g !== (saved.assignment[id] ?? null))))
    setNotice(
      result.unplaced.length > 0
        ? `정원이 모자라 ${result.unplaced.length}명은 미배정이에요. 아래에서 확인한 뒤 [배정 저장]을 눌러 주세요`
        : '화면에만 반영했어요. 확인한 뒤 [배정 저장]을 눌러 주세요',
    )
  }

  function onPick(registrationId: string, groupId: string | null) {
    setOverrides((prev) => ({ ...prev, [registrationId]: groupId }))
  }

  if (!canManage) return null
  const kinds = kindsOfRows(groupRows)
  const hasBundles = saved.bundles.length > 0
  return (
    <section aria-labelledby="assign-heading" className="card">
      <h2 id="assign-heading" className="section-title flags-title">
        배정 (차량·조·방)
      </h2>
      <div className="assign-row">
        <div className="field">
          <label htmlFor="assign-kind">종류</label>
          <input id="assign-kind" list="assign-kinds" value={kind} maxLength={20} onChange={(e) => setKind(e.target.value)} />
          <datalist id="assign-kinds">
            {[...new Set([DEFAULT_KIND, '조', '방', ...kinds])].map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
        </div>
        <div className="field">
          <label htmlFor="assign-capacity">정원 (공통, 비우면 제한 없음)</label>
          <input id="assign-capacity" inputMode="numeric" value={capacityText} onChange={(e) => setCapacityText(e.target.value)} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="assign-names">묶음 이름 (한 줄에 하나)</label>
        <textarea id="assign-names" className="assign-names" value={namesText} placeholder={'1호차\n2호차'} onChange={(e) => setNamesText(e.target.value)} />
      </div>
      <div className="inline-actions">
        <button type="button" className="btn" disabled={busy} onClick={() => void onSaveBundles()}>
          묶음 저장
        </button>
      </div>

      {hasBundles && (
        <>
          <ul className="assign-loads" aria-label="묶음별 인원">
            {loads.map((l) => (
              <li key={l.groupId} className={l.over ? 'badge badge-warn assign-load' : 'badge assign-load'}>
                {l.name} {l.count}
                {l.capacity !== null && `/${l.capacity}`}명
              </li>
            ))}
            <li className="badge assign-load">미배정 {unassigned}명</li>
          </ul>
          {overLoads.length > 0 && (
            <p role="alert" className="error">
              정원을 넘은 묶음: {overLoads.map((l) => `${l.name}(${l.count}/${l.capacity})`).join(', ')}
            </p>
          )}
          <div className="inline-actions">
            <button type="button" className="btn" disabled={busy || people.length === 0} onClick={onSplit}>
              균등 나누기
            </button>
            <label className="assign-check">
              <input type="checkbox" checked={redoAll} onChange={(e) => setRedoAll(e.target.checked)} />
              전체 다시 나누기
            </label>
          </div>
          <AssignPeopleList people={people} bundles={saved.bundles} assignment={assignment} saved={saved.assignment} disabled={busy} onPick={onPick} />
          <div className="inline-actions">
            <button type="button" className="btn btn-primary" disabled={busy || changes.length === 0} onClick={() => void onSaveAssignments()}>
              배정 저장{changes.length > 0 ? ` (${changes.length}명)` : ''}
            </button>
            {changes.length > 0 && (
              <button type="button" className="btn" disabled={busy} onClick={() => setOverrides({})}>
                되돌리기
              </button>
            )}
          </div>
        </>
      )}
      {notice && (
        <p role="status" className="muted">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  )
}
