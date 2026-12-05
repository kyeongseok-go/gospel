import type { Assignment, Bundle, Person } from './types'

interface AssignPeopleListProps {
  people: readonly Person[]
  bundles: readonly Bundle[]
  /** 지금 화면의 배정(저장 안 된 변경 포함). */
  assignment: Assignment
  /** 저장된 배정. 달라진 사람에 표시를 붙인다. */
  saved: Assignment
  disabled: boolean
  onPick: (registrationId: string, groupId: string | null) => void
}

/** 신청자마다 묶음 select. 바뀐 사람은 왼쪽 줄로 표시한다. */
export function AssignPeopleList({ people, bundles, assignment, saved, disabled, onPick }: AssignPeopleListProps) {
  return (
    <ul className="assign-people">
      {people.map((p) => {
        const current = assignment[p.id] ?? null
        const changed = current !== (saved[p.id] ?? null)
        return (
          <li key={p.id} className={changed ? 'assign-person is-changed' : 'assign-person'}>
            <span className="assign-who">
              {p.name}
              <small>{p.districtName}</small>
            </span>
            <select
              aria-label={`${p.name} 배정`}
              value={current ?? ''}
              disabled={disabled}
              onChange={(e) => onPick(p.id, e.target.value === '' ? null : e.target.value)}
            >
              <option value="">미배정</option>
              {bundles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </li>
        )
      })}
    </ul>
  )
}
