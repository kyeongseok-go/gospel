import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '../../core/session'
import { saveCount } from './api'
import { Gate } from './Gate'
import { ServicePicker } from './ServicePicker'
import { MAX_COUNT, MODE_LABEL, parseCount } from './texts'
import type { Mode } from './types'
import { useServiceChoice } from './useServiceChoice'
import './attendance.css'

const ALL_MODES: readonly Mode[] = ['onsite', 'online']
type Inputs = Record<Mode, string>
const BLANK: Inputs = { onsite: '', online: '' }

export function CountPage() {
  return <Gate title="예배 인원 제출">{(unit) => <CountBody unit={unit} />}</Gate>
}

function CountBody({ unit }: { unit: string }) {
  const [params] = useSearchParams()
  const me = useSession((s) => s.me)
  const choice = useServiceChoice({ serviceId: params.get('service'), date: params.get('date') })
  const { sessionId, type, readOnly } = choice
  const [inputs, setInputs] = useState<Inputs>(BLANK)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const unitName = me?.roles.find((r) => r.unitId === unit)?.unitName ?? '선교부'
  const modes = ALL_MODES.filter((m) => type?.allowed_modes.includes(m) ?? m === 'onsite')

  async function save() {
    if (!sessionId) return
    setError(null)
    setDone(null)
    const entries: Array<[Mode, number]> = []
    for (const mode of modes) {
      if (inputs[mode].trim() === '') continue
      const n = parseCount(inputs[mode])
      if (n === null) {
        setError(`${MODE_LABEL[mode]} 인원은 0에서 ${MAX_COUNT} 사이의 숫자로 적어 주세요.`)
        return
      }
      entries.push([mode, n])
    }
    if (entries.length === 0) {
      setError('저장할 숫자를 적어 주세요.')
      return
    }
    setBusy(true)
    try {
      for (const [mode, n] of entries) await saveCount(sessionId, unit, mode, n)
      setDone(`저장했어요. ${entries.map(([m, n]) => `${MODE_LABEL[m]} ${n}명`).join(' · ')}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.')
    } finally {
      setBusy(false)
    }
  }

  function change(mode: Mode, value: string) {
    setInputs((prev) => ({ ...prev, [mode]: value }))
    setDone(null)
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>{unitName} 예배 인원</h1>
      </div>
      <ServicePicker choice={choice} />
      <p className="muted">같은 예배에 다시 저장하면 앞서 적은 숫자를 덮어써요.</p>
      <form
        className="card"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        {modes.map((mode) => (
          <div className="field" key={mode}>
            <label htmlFor={`att-count-${mode}`}>{`${MODE_LABEL[mode]} 인원`}</label>
            <input
              id={`att-count-${mode}`}
              inputMode="numeric"
              autoComplete="off"
              value={inputs[mode]}
              disabled={readOnly}
              onChange={(e) => change(mode, e.target.value)}
            />
          </div>
        ))}
        <button type="submit" className="btn btn-primary btn-block" disabled={!sessionId || readOnly || busy}>
          저장
        </button>
      </form>
      {(choice.error || error) && (
        <p className="error" role="alert">
          {choice.error ?? error}
        </p>
      )}
      {done && (
        <p className="badge badge-ok" role="status">
          {done}
        </p>
      )}
    </main>
  )
}
