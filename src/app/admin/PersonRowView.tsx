import { useState } from 'react'
import { anonymizePerson, errorText, movePerson, setPerson } from './api'
import type { OrgUnit, PersonRow, PersonStatus } from './types'

const STATUS_OPTIONS: readonly { value: PersonStatus; label: string }[] = [
  { value: 'active', label: '재적' },
  { value: 'visitor', label: '방문' },
  { value: 'graduated', label: '졸업' },
  { value: 'left', label: '이탈' },
]

interface Props {
  row: PersonRow
  cells: readonly OrgUnit[]
  parentName: (id: string | null) => string
  categories: readonly string[]
  canManage: boolean
  onChanged: (message: string) => void
  onError: (message: string) => void
}

export function PersonRowView({ row, cells, parentName, categories, canManage, onChanged, onError }: Props) {
  const [status, setStatus] = useState<PersonStatus>(row.status)
  const [category, setCategory] = useState(row.category ?? '')
  const [cellId, setCellId] = useState(row.unitId)
  const [busy, setBusy] = useState(false)
  const categoryChoices = [...new Set([...(row.category ? [row.category] : []), ...categories])]
  const statusChanged = status !== row.status
  const categoryChanged = category !== (row.category ?? '') && category !== ''
  const moved = cellId !== row.unitId
  const dirty = statusChanged || categoryChanged || moved
  const anonymized = row.name === '익명'

  async function save() {
    setBusy(true)
    try {
      if (statusChanged || categoryChanged) {
        await setPerson(row.personId, statusChanged ? status : null, categoryChanged ? category : null)
      }
      if (moved) await movePerson(row.personId, cellId)
      onChanged(`${row.name} 님을 저장했어요.`)
    } catch (e) {
      onError(errorText(e))
      setBusy(false)
    }
  }

  async function anonymize() {
    const ok = window.confirm(
      `${row.name} 님의 이름과 연락처를 지워 '익명'으로 바꿉니다. 출석·신청 집계는 남지만 되돌릴 수 없어요. 계속할까요?`,
    )
    if (!ok) return
    setBusy(true)
    try {
      await anonymizePerson(row.personId)
      onChanged('익명으로 바꿨어요.')
    } catch (e) {
      onError(errorText(e))
      setBusy(false)
    }
  }

  const cellLabel = (c: OrgUnit) => `${parentName(c.parentId)} ${c.name}`.trim()

  return (
    <tr>
      <th scope="row">{row.name}</th>
      <td>
        {canManage ? (
          <select className="admin-select" aria-label={`${row.name} 구분`} value={category} onChange={(e) => setCategory(e.target.value)}>
            {row.category === null && <option value="">(없음)</option>}
            {categoryChoices.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        ) : (
          (row.category ?? '')
        )}
      </td>
      <td>
        {canManage ? (
          <select className="admin-select" aria-label={`${row.name} 상태`} value={status} onChange={(e) => setStatus(e.target.value as PersonStatus)}>
            {STATUS_OPTIONS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        ) : (
          (STATUS_OPTIONS.find((s) => s.value === row.status)?.label ?? row.status)
        )}
      </td>
      <td>
        {canManage ? (
          <select className="admin-select" aria-label={`${row.name} 구역 이동`} value={cellId} onChange={(e) => setCellId(e.target.value)}>
            {!cells.some((c) => c.id === row.unitId) && <option value={row.unitId}>{row.unitName}</option>}
            {cells.map((c) => (
              <option key={c.id} value={c.id}>
                {cellLabel(c)}
              </option>
            ))}
          </select>
        ) : (
          row.unitName
        )}
      </td>
      <td>
        {canManage && (
          <div className="admin-actions">
            <button type="button" className="btn btn-sm btn-primary" aria-label={`${row.name} 저장`} disabled={!dirty || busy} onClick={() => void save()}>
              저장
            </button>
            <button type="button" className="btn btn-sm btn-danger" aria-label={`${row.name} 익명화`} disabled={busy || anonymized} onClick={() => void anonymize()}>
              익명화
            </button>
          </div>
        )}
      </td>
    </tr>
  )
}
