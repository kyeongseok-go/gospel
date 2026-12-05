import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { errorMessage, fetchClosedOptions, fetchDistricts, fetchEvent, fetchMyRegistration, updateMyRegistration } from './api'
import { fullSelectionErrors, type FullOptionMap } from './optionCapacity'
import { normalizeAnswers, toDraft, validateAnswers } from './answers'
import { QuestionFields } from './QuestionFields'
import { clearStoredToken, loadStoredToken } from './storage'
import { statusLabel } from './summary'
import type { Draft, DraftValue, EventRow, MyRegistration } from './types'

interface Loaded {
  registration: MyRegistration
  event: EventRow
  districtName: string
  closedOptions: FullOptionMap
}

/** /r/:token — 수정 링크로 들어온 본인이 답을 고치거나 신청을 취소한다. */
export function EditPage() {
  const { token = '' } = useParams()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [cancelled, setCancelled] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const registration = await fetchMyRegistration(token)
        const event = await fetchEvent(registration.eventId)
        if (!event) throw new Error('행사를 찾을 수 없어요')
        const [districts, closedOptions] = await Promise.all([
          fetchDistricts(event.org_unit_id),
          // 내가 잡고 있는 자리는 마감으로 막지 않는다(신청 상태일 때만 집계에 들어 있다).
          fetchClosedOptions(event, registration.status === 'registered' ? registration.answers : {}),
        ])
        if (!alive) return
        const districtName = districts.find((d) => d.id === registration.districtId)?.name ?? ''
        setLoaded({ registration, event, districtName, closedOptions })
        setDraft(toDraft(event.questions, registration.answers))
        setCancelled(registration.status === 'cancelled')
      } catch (err) {
        if (alive) setLoadError(errorMessage(err))
      }
    }
    void load()
    return () => {
      alive = false
    }
  }, [token])

  if (loadError) {
    return (
      <main className="page">
        <p role="alert" className="error">
          {loadError}
        </p>
      </main>
    )
  }
  if (!loaded) {
    return (
      <main className="page">
        <p className="muted" role="status">
          불러오는 중…
        </p>
      </main>
    )
  }

  const { registration, event, districtName, closedOptions } = loaded

  function setAnswer(id: string, value: DraftValue) {
    setDraft((prev) => ({ ...prev, [id]: value }))
    setMessage(null)
  }

  async function save() {
    const errors = { ...validateAnswers(event.questions, draft), ...fullSelectionErrors(event.questions, draft, closedOptions) }
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) {
      setMessage({ kind: 'error', text: '답하지 않았거나 잘못된 답이 있어요' })
      return
    }
    setBusy(true)
    try {
      await updateMyRegistration(token, normalizeAnswers(event.questions, draft), false)
      setMessage({ kind: 'ok', text: '저장했어요' })
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  async function cancel() {
    if (!window.confirm('정말 신청을 취소할까요? 취소하면 되돌릴 수 없어요.')) return
    setBusy(true)
    try {
      await updateMyRegistration(token, {}, true)
      if (loadStoredToken(event.id) === token) clearStoredToken(event.id)
      setCancelled(true)
      setMessage(null)
    } catch (err) {
      setMessage({ kind: 'error', text: errorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  if (cancelled) {
    return (
      <main className="page">
        <div className="page-head">
          <h1>{event.title}</h1>
        </div>
        <section className="card" aria-labelledby="cancelled-heading">
          <h2 id="cancelled-heading">신청이 취소됐어요</h2>
          <p className="muted">다시 신청하려면 단톡방의 신청 링크로 새로 신청해 주세요.</p>
        </section>
      </main>
    )
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>{event.title}</h1>
      </div>
      <p>
        {districtName && <span>{districtName} · </span>}
        <strong>{registration.name}</strong>{' '}
        <span className={registration.status === 'registered' ? 'badge badge-ok' : 'badge badge-warn'}>
          {statusLabel(registration.status)}
        </span>
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
        noValidate
      >
        <QuestionFields
          questions={event.questions}
          draft={draft}
          errors={fieldErrors}
          onChange={setAnswer}
          idPrefix="edit-q"
          closedOptions={closedOptions}
        />
        {message && (
          <p role={message.kind === 'error' ? 'alert' : 'status'} className={message.kind === 'error' ? 'error' : 'ok-text'}>
            {message.text}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          답 저장
        </button>
      </form>
      <hr className="divider" />
      <button type="button" className="btn btn-block btn-danger" disabled={busy} onClick={() => void cancel()}>
        신청 취소
      </button>
    </main>
  )
}
