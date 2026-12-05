import { formatDateLabel } from './texts'
import type { ServiceChoice } from './useServiceChoice'
import './attendance.css'

interface Props {
  choice: ServiceChoice
}

/** 예배 종류 칩 + 날짜 선택. */
export function ServicePicker({ choice }: Props) {
  const { types, type, date, dateOptions, selectType, selectDate } = choice
  if (!types) return <p className="muted" role="status">예배 목록을 불러오는 중…</p>
  if (types.length === 0) return <p className="muted">등록된 예배가 없어요.</p>
  return (
    <div className="att-picker">
      <fieldset className="att-chips">
        <legend className="att-sr-only">예배 종류</legend>
        {types.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn att-chip${t.id === type?.id ? ' att-chip-on' : ''}`}
            aria-pressed={t.id === type?.id}
            onClick={() => selectType(t.id)}
          >
            {t.name}
          </button>
        ))}
      </fieldset>
      <div className="field att-date">
        <label htmlFor="att-date">날짜</label>
        <select id="att-date" value={date ?? ''} onChange={(e) => selectDate(e.target.value)}>
          {dateOptions.map((d, i) => (
            <option key={d} value={d}>
              {i >= 6 ? `${d.slice(0, 4)}년 ` : ''}
              {formatDateLabel(d)}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
