import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { fetchServiceTypeRows, saveServiceType, type ServiceTypeRow } from './api'
import {
  emptyServiceTypeForm,
  formFromServiceType,
  toServiceTypePayload,
  validateServiceTypeForm,
  type ServiceTypeForm,
} from './serviceTypeForm'
import './attendance.css'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const
const MODE_LABEL = { onsite: '현장', online: '온라인' } as const

const errText = (e: unknown) => (e instanceof Error ? e.message : '알 수 없는 오류가 났어요.')

interface Props {
  unit: string
  /** 저장 뒤 다른 탭의 예배 목록을 다시 불러오게 한다. */
  onSaved: () => void
}

/** 탭 (e) 예배 종류: 목록과 추가·수정 폼. 권한·허용 오류는 서버 메시지를 그대로 보인다. */
export function ServiceTypesTab({ unit, onSaved }: Props) {
  const [rows, setRows] = useState<ServiceTypeRow[] | null>(null)
  const [form, setForm] = useState<ServiceTypeForm | null>(null)
  const [formUnit, setFormUnit] = useState(unit)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let alive = true
    fetchServiceTypeRows()
      .then((list) => alive && setRows(list))
      .catch((e: unknown) => alive && setError(errText(e)))
    return () => {
      alive = false
    }
  }, [reloadKey])

  const patch = useCallback((p: Partial<ServiceTypeForm>) => setForm((f) => (f ? { ...f, ...p } : f)), [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    const problem = validateServiceTypeForm(form)
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError(null)
    try {
      await saveServiceType(toServiceTypePayload(form, formUnit))
      setForm(null)
      setReloadKey((n) => n + 1)
      onSaved()
    } catch (err) {
      setError(errText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!rows && !error && (
        <p className="muted" role="status">
          불러오는 중…
        </p>
      )}
      {rows && rows.length === 0 && <p className="muted">등록된 예배 종류가 없어요.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data att-types">
            <caption>예배 종류 목록</caption>
            <thead>
              <tr>
                <th scope="col">이름</th>
                <th scope="col">요일</th>
                <th scope="col">허용</th>
                <th scope="col" className="num">
                  순서
                </th>
                <th scope="col">
                  <span className="att-sr-only">수정</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id}>
                  <th scope="row">{t.name}</th>
                  <td>{WEEKDAYS[t.weekday]}</td>
                  <td>{t.allowed_modes.map((m) => MODE_LABEL[m]).join('·')}</td>
                  <td className="num">{t.sort}</td>
                  <td>
                    <button
                      type="button"
                      className="btn"
                      aria-label={`${t.name} 수정`}
                      onClick={() => {
                        setError(null)
                        setFormUnit(t.org_unit_id)
                        setForm(formFromServiceType(t))
                      }}
                    >
                      수정
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!form && rows && (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setError(null)
            setFormUnit(unit)
            setForm(emptyServiceTypeForm(rows))
          }}
        >
          예배 종류 추가
        </button>
      )}
      {form && (
        <form className="att-type-form" onSubmit={(e) => void submit(e)} aria-label={form.id ? '예배 종류 수정' : '예배 종류 추가'}>
          <div className="field">
            <label htmlFor="att-type-name">이름</label>
            <input id="att-type-name" value={form.name} maxLength={40} onChange={(e) => patch({ name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="att-type-weekday">요일</label>
            <select id="att-type-weekday" value={form.weekday} onChange={(e) => patch({ weekday: Number(e.target.value) })}>
              {WEEKDAYS.map((w, i) => (
                <option key={w} value={i}>
                  {w}요일
                </option>
              ))}
            </select>
          </div>
          <fieldset className="att-type-modes">
            <legend>허용하는 참석 방식</legend>
            <label>
              <input type="checkbox" checked={form.onsite} onChange={(e) => patch({ onsite: e.target.checked })} /> 현장
            </label>
            <label>
              <input type="checkbox" checked={form.online} onChange={(e) => patch({ online: e.target.checked })} /> 온라인
            </label>
          </fieldset>
          <div className="field">
            <label htmlFor="att-type-sort">순서</label>
            <input id="att-type-sort" type="number" min={0} step={1} value={Number.isNaN(form.sort) ? '' : form.sort} onChange={(e) => patch({ sort: e.target.valueAsNumber })} />
          </div>
          <div className="att-type-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? '저장 중…' : '저장'}
            </button>
            <button type="button" className="btn" onClick={() => setForm(null)}>
              취소
            </button>
          </div>
        </form>
      )}
    </>
  )
}
