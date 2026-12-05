import { useReducer, useState, type FormEvent } from 'react'
import { errorMessage, saveEvent } from './api'
import {
  emptyEventForm,
  formFromEvent,
  toSavePayload,
  validateEventForm,
  type EventForm,
} from './eventForm'
import { QuestionEditor } from './QuestionEditor'
import { questionsReducer, validateQuestions, type QuestionsAction } from './questions'
import type { EventKind, EventRow } from './types'

interface EventEditorProps {
  unitId: string
  /** 있으면 고치기, 없으면 새로 만들기. */
  event?: EventRow
  onSaved: (eventId: string) => void
}

type TextField = 'title' | 'description' | 'deadline' | 'capacity' | 'startsAt' | 'place'

type FormAction =
  | { type: 'field'; field: TextField; value: string }
  | { type: 'closeWhenFull'; value: boolean }
  | { type: 'kind'; value: EventKind }
  | QuestionsAction

function formReducer(state: EventForm, action: FormAction): EventForm {
  if (action.type === 'field') return { ...state, [action.field]: action.value }
  if (action.type === 'closeWhenFull') return { ...state, closeWhenFull: action.value }
  if (action.type === 'kind') return { ...state, kind: action.value }
  return { ...state, questions: questionsReducer(state.questions, action) }
}

/** 행사 만들기·고치기 폼. 저장은 frm_save_event. */
export function EventEditor({ unitId, event, onSaved }: EventEditorProps) {
  const [form, dispatch] = useReducer(formReducer, event, (initial) => (initial ? formFromEvent(initial) : emptyEventForm()))
  const [problems, setProblems] = useState<string[]>([])
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)

  const setField = (field: TextField) => (value: string) => {
    dispatch({ type: 'field', field, value })
    setSaved(false)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found = [...Object.values(validateEventForm(form)), ...validateQuestions(form.questions)]
    setProblems(found)
    if (found.length > 0) return
    setBusy(true)
    try {
      const id = await saveEvent(toSavePayload(form, unitId, event?.id))
      setSaved(true)
      onSaved(id)
    } catch (err) {
      setProblems([errorMessage(err)])
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <div className="field">
        <label htmlFor="ev-kind">종류</label>
        <select
          id="ev-kind"
          value={form.kind}
          onChange={(e) => {
            dispatch({ type: 'kind', value: e.target.value as EventKind })
            setSaved(false)
          }}
        >
          <option value="event">행사</option>
          <option value="reply">회신 받기</option>
        </select>
        <span className="muted">회신 받기는 교구마다 한 번씩 답을 받고, 아직 안 한 교구를 모아 보여 줘요</span>
      </div>
      <div className="field">
        <label htmlFor="ev-title">행사 이름</label>
        <input id="ev-title" value={form.title} maxLength={80} onChange={(e) => setField('title')(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="ev-description">설명</label>
        <textarea
          id="ev-description"
          rows={3}
          value={form.description}
          onChange={(e) => setField('description')(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="ev-starts-at">일시</label>
        <input
          id="ev-starts-at"
          type="datetime-local"
          value={form.startsAt}
          onChange={(e) => setField('startsAt')(e.target.value)}
        />
        <span className="muted">비우면 신청 화면에 일시를 보이지 않아요</span>
      </div>
      <div className="field">
        <label htmlFor="ev-place">장소</label>
        <input id="ev-place" value={form.place} maxLength={80} onChange={(e) => setField('place')(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="ev-deadline">신청 마감</label>
        <input
          id="ev-deadline"
          type="datetime-local"
          value={form.deadline}
          onChange={(e) => setField('deadline')(e.target.value)}
        />
        <span className="muted">비우면 마감 없이 받아요</span>
      </div>
      <div className="field">
        <label htmlFor="ev-capacity">정원</label>
        <input
          id="ev-capacity"
          inputMode="numeric"
          value={form.capacity}
          onChange={(e) => setField('capacity')(e.target.value)}
        />
        <span className="muted">비우면 정원 없이 받아요. 넘치면 대기로 접수돼요</span>
      </div>
      <div className="field">
        <label className="choice-card">
          <input
            type="checkbox"
            checked={form.closeWhenFull}
            onChange={(e) => {
              dispatch({ type: 'closeWhenFull', value: e.target.checked })
              setSaved(false)
            }}
          />
          <span>정원이 차면 대기 없이 마감</span>
        </label>
      </div>
      <h3 className="section-title">신청 질문</h3>
      <QuestionEditor questions={form.questions} dispatch={dispatch} />
      {problems.length > 0 && (
        <ul role="alert" className="error problem-list">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      {saved && (
        <p role="status" className="ok-text">
          저장했어요
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
        {event ? '행사 저장' : '행사 만들기'}
      </button>
    </form>
  )
}
