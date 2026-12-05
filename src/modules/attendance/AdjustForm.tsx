import { useEffect, useState, type FormEvent } from 'react'
import { fetchServiceTypes, saveAdjustment } from './api'
import { MAX_ADJUST, MAX_REASON, validateAdjustment } from './rollup'
import { MODE_LABEL } from './texts'
import type { Mode, ServiceType } from './types'
import './attendance.css'

interface Props {
  /** 현재 표의 자식 단위 */
  units: ReadonlyArray<{ id: string; name: string }>
  onSaved: () => void
}

type Status = { kind: 'idle' } | { kind: 'saving' } | { kind: 'error'; message: string } | { kind: 'saved' }

/** "보정값 추가": 합계에 더하거나 빼는 숫자를 사유와 함께 남긴다. 권한이 없으면 서버가 막고 오류를 보여준다. */
export function AdjustForm({ units, onSaved }: Props) {
  const [types, setTypes] = useState<ServiceType[]>([])
  const [typesError, setTypesError] = useState<string | null>(null)
  const [unit, setUnit] = useState('')
  const [serviceType, setServiceType] = useState('')
  const [mode, setMode] = useState<Mode>('onsite')
  const [delta, setDelta] = useState('')
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  useEffect(() => {
    let alive = true
    fetchServiceTypes()
      .then((list) => alive && setTypes(list))
      .catch((e: unknown) => alive && setTypesError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const check = validateAdjustment({ unit, serviceType, mode, delta, reason })
    if (!check.ok) {
      setStatus({ kind: 'error', message: check.message })
      return
    }
    const v = check.value
    setStatus({ kind: 'saving' })
    try {
      await saveAdjustment(v.unit, v.serviceType, v.mode, v.delta, v.reason)
      setStatus({ kind: 'saved' })
      setDelta('')
      setReason('')
      onSaved()
    } catch (err) {
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : '알 수 없는 오류가 났어요.' })
    }
  }

  return (
    <form className="att-adjust-form" onSubmit={(e) => void submit(e)} aria-labelledby="att-adjust-title">
      <h2 id="att-adjust-title">보정값 추가</h2>
      <p className="muted att-hint">합계에 더하거나 빼는 숫자예요. 저장한 날 이후의 예배부터 적용돼요. 관리 권한이 필요해요.</p>
      <div className="field">
        <label htmlFor="att-adj-unit">단위</label>
        <select id="att-adj-unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="">단위 고르기</option>
          {units.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="att-adj-service">예배 종류</label>
        <select id="att-adj-service" value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
          <option value="">예배 고르기</option>
          {types.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      {typesError && (
        <p className="error" role="alert">
          {typesError}
        </p>
      )}
      <div className="att-adjust-pair">
        <div className="field">
          <label htmlFor="att-adj-mode">현장/온라인</label>
          <select id="att-adj-mode" value={mode} onChange={(e) => setMode(e.target.value as Mode)}>
            {(Object.keys(MODE_LABEL) as Mode[]).map((m) => (
              <option key={m} value={m}>
                {MODE_LABEL[m]}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="att-adj-delta">보정 숫자 (+/-)</label>
          <input
            id="att-adj-delta"
            type="text"
            inputMode="numeric"
            placeholder={`예: +2, -3 (최대 ${MAX_ADJUST})`}
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label htmlFor="att-adj-reason">사유</label>
        <input
          id="att-adj-reason"
          type="text"
          maxLength={MAX_REASON}
          placeholder="예: 찬양팀 별도 집계"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      {status.kind === 'error' && (
        <p className="error" role="alert">
          {status.message}
        </p>
      )}
      {status.kind === 'saved' && (
        <p className="muted" role="status">
          보정값을 저장했어요. 표를 다시 불러왔어요.
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={status.kind === 'saving'}>
        {status.kind === 'saving' ? '저장 중…' : '보정값 저장'}
      </button>
    </form>
  )
}
