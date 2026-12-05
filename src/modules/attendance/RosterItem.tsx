import { Link } from 'react-router-dom'
import { useLongPress } from './useLongPress'
import { MODE_LABEL } from './texts'
import type { RosterRow } from './types'
import './attendance.css'

interface Props {
  row: RosterRow
  readOnly: boolean
  /** 이 화면에서 적은 결석 사유(서버 명단에는 사유가 없다). */
  reason?: string
  onToggle: () => void
  onOpenSheet: () => void
}

/** 명단 한 줄. 탭 = 현장 토글, 길게 누르기 또는 "구분" = 현장/온라인/해제 선택. */
export function RosterItem({ row, readOnly, reason, onToggle, onOpenSheet }: Props) {
  const press = useLongPress(onOpenSheet)
  const stateId = `att-state-${row.person_id}`
  const stateText = row.mode ? `✓ ${MODE_LABEL[row.mode]}` : reason ? `미입력 · ${reason}` : '미입력'
  const trendTo = `/attendance/person/${row.person_id}?name=${encodeURIComponent(row.name)}`
  return (
    <li className="att-row">
      <button
        type="button"
        className="att-row-main"
        data-mode={row.mode ?? 'none'}
        aria-label={`${row.name} 출석`}
        aria-pressed={row.mode !== null}
        aria-describedby={stateId}
        disabled={readOnly}
        onClick={onToggle}
        {...press}
      >
        <span className="att-name">
          {row.name}
          {row.status === 'visitor' && <small className="badge att-new"> 새가족</small>}
        </span>
        <span id={stateId} className="att-state">
          {stateText}
        </span>
      </button>
      <button
        type="button"
        className="btn att-more"
        aria-label={`${row.name} 구분 선택`}
        disabled={readOnly}
        onClick={onOpenSheet}
      >
        구분
      </button>
      <Link className="att-trend-link" to={trendTo} aria-label={`${row.name} 추이 보기`}>
        추이
      </Link>
    </li>
  )
}
