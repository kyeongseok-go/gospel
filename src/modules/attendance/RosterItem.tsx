import { useLongPress } from './useLongPress'
import { MODE_LABEL } from './texts'
import type { RosterRow } from './types'
import './attendance.css'

interface Props {
  row: RosterRow
  readOnly: boolean
  onToggle: () => void
  onOpenSheet: () => void
}

/** 명단 한 줄. 탭 = 현장 토글, 길게 누르기 또는 "구분" = 현장/온라인/해제 선택. */
export function RosterItem({ row, readOnly, onToggle, onOpenSheet }: Props) {
  const press = useLongPress(onOpenSheet)
  const stateId = `att-state-${row.person_id}`
  const stateText = row.mode ? `✓ ${MODE_LABEL[row.mode]}` : '미입력'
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
          {row.status === 'visitor' && <small className="muted"> 방문</small>}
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
    </li>
  )
}
