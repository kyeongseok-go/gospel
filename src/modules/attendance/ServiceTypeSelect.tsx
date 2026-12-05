import type { ServiceType } from './types'
import './attendance.css'

interface Props {
  id: string
  types: readonly ServiceType[]
  value: string | null
  onChange: (id: string) => void
}

/** 예배 종류 고르기(날짜 없이). 관리자 표 화면에서 쓴다. */
export function ServiceTypeSelect({ id, types, value, onChange }: Props) {
  return (
    <div className="field att-date">
      <label htmlFor={id}>예배 종류</label>
      <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {types.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </div>
  )
}
