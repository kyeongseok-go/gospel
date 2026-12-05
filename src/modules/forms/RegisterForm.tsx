import { useState, type FormEvent } from 'react'
import { errorMessage, registerFor } from './api'
import { normalizeAnswers, validateAnswers } from './answers'
import { ConsentBox } from './ConsentBox'
import { isFullClosedError } from './eventRules'
import { fullSelectionErrors, type FullOptionMap } from './optionCapacity'
import { QuestionFields } from './QuestionFields'
import { RegistrationDone } from './RegistrationDone'
import { saveStoredToken } from './storage'
import type { District, Draft, DraftValue, EventRow, RegisterResult } from './types'

const MAX_NAME_LENGTH = 30
const LAST4_PATTERN = /^\d{4}$/

interface RegisterFormProps {
  event: EventRow
  districts: readonly District[]
  /** 정원이 찬 선택지. 없으면 모두 열려 있다. */
  closedOptions?: FullOptionMap
}

type Completed = Extract<RegisterResult, { ok: true }>

export function RegisterForm({ event, districts, closedOptions = {} }: RegisterFormProps) {
  const [districtId, setDistrictId] = useState('')
  const [name, setName] = useState('')
  const [draft, setDraft] = useState<Draft>({})
  const [consent, setConsent] = useState(false)
  const [needLast4, setNeedLast4] = useState(false)
  const [last4, setLast4] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<Completed | null>(null)

  if (done) {
    return <RegistrationDone eventTitle={event.title} status={done.status} editToken={done.editToken} />
  }

  function setAnswer(id: string, value: DraftValue) {
    setDraft((prev) => ({ ...prev, [id]: value }))
  }

  /** 서버에 보내기 전에 막을 수 있는 입력 오류를 모은다. */
  function collectErrors(): { general: string | null; fields: Record<string, string> } {
    const fields = { ...validateAnswers(event.questions, draft), ...fullSelectionErrors(event.questions, draft, closedOptions) }
    if (!districtId) return { general: '교구를 골라 주세요', fields }
    if (name.trim() === '') return { general: '이름을 적어 주세요', fields }
    if (name.trim().length > MAX_NAME_LENGTH) return { general: `이름은 ${MAX_NAME_LENGTH}자까지예요`, fields }
    if (Object.keys(fields).length > 0) return { general: '답하지 않은 질문이 있어요', fields }
    if (needLast4 && !LAST4_PATTERN.test(last4)) return { general: '전화번호 뒷 4자리를 숫자 4개로 넣어 주세요', fields }
    if (!consent) return { general: '개인정보 수집·이용에 동의해야 신청할 수 있어요', fields }
    return { general: null, fields }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const { general, fields } = collectErrors()
    setFieldErrors(fields)
    setFormError(general)
    if (general) return
    setBusy(true)
    try {
      const result = await registerFor({
        eventId: event.id,
        districtId,
        name: name.trim(),
        last4: needLast4 ? last4 : '',
        answers: normalizeAnswers(event.questions, draft),
      })
      if (!result.ok) {
        setFormError(needLast4 ? '뒷 4자리가 맞지 않아요. 다시 확인해 주세요' : null)
        setNeedLast4(true)
        return
      }
      saveStoredToken(event.id, result.editToken)
      setDone(result)
    } catch (err) {
      const message = errorMessage(err)
      setFormError(isFullClosedError(message) ? '정원이 차서 마감됐어요' : message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <div className="field">
        <label htmlFor="reg-district">교구</label>
        <select id="reg-district" value={districtId} onChange={(e) => setDistrictId(e.target.value)}>
          <option value="">교구를 골라 주세요</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="reg-name">이름</label>
        <input
          id="reg-name"
          autoComplete="name"
          maxLength={MAX_NAME_LENGTH}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      {needLast4 && (
        <div className="field">
          <label htmlFor="reg-last4">전화번호 뒷 4자리</label>
          <p className="muted" id="reg-last4-hint">
            같은 교구에 같은 이름이 있어요. 전화번호 뒷 4자리를 넣어 주세요
          </p>
          <input
            id="reg-last4"
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            aria-describedby="reg-last4-hint"
            value={last4}
            onChange={(e) => setLast4(e.target.value.replace(/\D/g, ''))}
          />
        </div>
      )}
      <QuestionFields
        questions={event.questions}
        draft={draft}
        errors={fieldErrors}
        onChange={setAnswer}
        idPrefix="reg-q"
        closedOptions={closedOptions}
      />
      <ConsentBox />
      <div className="field consent-check">
        <label className="choice-card">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>개인정보 수집·이용에 동의합니다</span>
        </label>
      </div>
      {formError && (
        <p role="alert" className="error">
          {formError}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {busy ? '보내는 중…' : '신청'}
      </button>
    </form>
  )
}
