import type { BulkAction, RegistrationFilter } from './registrationFilter'
import type { District, MatchState, RegistrationStatus } from './types'

interface RegistrationFiltersProps {
  filter: RegistrationFilter
  districts: readonly Pick<District, 'id' | 'name'>[]
  onChange: (next: RegistrationFilter) => void
}

const STATUS_OPTIONS: ReadonlyArray<['all' | RegistrationStatus, string]> = [
  ['all', '상태 전체'],
  ['registered', '신청'],
  ['waitlist', '대기'],
  ['cancelled', '취소'],
]
const MATCH_OPTIONS: ReadonlyArray<['all' | MatchState, string]> = [
  ['all', '명단 대조 전체'],
  ['matched', '명단 일치'],
  ['unlisted', '명단에 없음'],
  ['ambiguous', '동명이인 확인'],
]

/** 신청 표 필터: 상태 · 명단 대조 · 교구 · 회비 미납. */
export function RegistrationFilters({ filter, districts, onChange }: RegistrationFiltersProps) {
  return (
    <div className="filter-bar" role="group" aria-label="신청 표 필터">
      <select
        aria-label="상태 필터"
        value={filter.status}
        onChange={(e) => onChange({ ...filter, status: e.target.value as RegistrationFilter['status'] })}
      >
        {STATUS_OPTIONS.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      <select
        aria-label="명단 대조 필터"
        value={filter.match}
        onChange={(e) => onChange({ ...filter, match: e.target.value as RegistrationFilter['match'] })}
      >
        {MATCH_OPTIONS.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
      <select aria-label="교구 필터" value={filter.districtId} onChange={(e) => onChange({ ...filter, districtId: e.target.value })}>
        <option value="">교구 전체</option>
        {districts.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
      <label className="check-row">
        <input type="checkbox" checked={filter.unpaidOnly} onChange={(e) => onChange({ ...filter, unpaidOnly: e.target.checked })} />
        <span>회비 미납만</span>
      </label>
    </div>
  )
}

interface BulkBarProps {
  selectedCount: number
  busy: boolean
  onRun: (action: BulkAction) => void
}

/** 체크한 행 일괄 처리 막대. */
export function BulkBar({ selectedCount, busy, onRun }: BulkBarProps) {
  if (selectedCount === 0) return null
  return (
    <div className="inline-actions bulk-bar" role="group" aria-label="일괄 처리">
      <span>{selectedCount}명 선택</span>
      <button type="button" className="btn" disabled={busy} onClick={() => onRun('markPaid')}>
        회비 냈음으로
      </button>
      <button type="button" className="btn btn-danger" disabled={busy} onClick={() => onRun('cancel')}>
        신청 취소
      </button>
    </div>
  )
}
