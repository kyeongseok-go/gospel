import { useState, type FormEvent } from 'react'
import { errorMessage, searchDistrictPeople } from './api'
import { formatCandidate, type PersonCandidate } from './eventRules'
import type { RegistrationRow } from './types'

interface PersonLinkerProps {
  row: RegistrationRow
  busy: boolean
  onPick: (personId: string) => void
  onClose: () => void
}

/** 명단 밖·확인 필요 신청을 같은 교구의 명단 사람에게 연결한다. 이름으로 검색해 하나를 고른다. */
export function PersonLinker({ row, busy, onPick, onClose }: PersonLinkerProps) {
  const [query, setQuery] = useState(row.name)
  const [found, setFound] = useState<PersonCandidate[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [searching, setSearching] = useState(false)

  async function search(e: FormEvent) {
    e.preventDefault()
    setSearching(true)
    setError(null)
    try {
      setFound(await searchDistrictPeople(row.district_id, query.trim()))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="row-editor">
      <form onSubmit={(e) => void search(e)} className="field">
        <label htmlFor={`pl-${row.id}`}>{row.district_name}에서 이름 찾기</label>
        <input id={`pl-${row.id}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="inline-actions">
          <button type="submit" className="btn btn-primary" disabled={searching}>
            검색
          </button>
          <button type="button" className="btn" onClick={onClose}>
            닫기
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {found && found.length === 0 && <p className="muted">이 교구 명단에서 찾지 못했어요.</p>}
      {found && found.length > 0 && (
        <ul className="candidate-list" aria-label="연결할 사람 후보">
          {found.map((person) => (
            <li key={person.person_id}>
              <button type="button" className="btn" disabled={busy} onClick={() => onPick(person.person_id)}>
                {formatCandidate(person)} 로 연결
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
