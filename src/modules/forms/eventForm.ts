import { cleanOptionCapacity } from './questions'
import type { EventRow, Question } from './types'

export interface EventForm {
  title: string
  description: string
  questions: Question[]
  /** `<input type="datetime-local">` 값(YYYY-MM-DDTHH:MM). 비우면 마감 없음. */
  deadline: string
  /** 숫자 문자열. 비우면 정원 없음. */
  capacity: string
}

export interface SavePayload {
  id?: string
  orgUnitId: string
  title: string
  description: string
  questions: Question[]
  deadline: string | null
  capacity: number | null
}

const MAX_TITLE_LENGTH = 80

export function emptyEventForm(): EventForm {
  return { title: '', description: '', questions: [], deadline: '', capacity: '' }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function toDatetimeLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** datetime-local 값을 ISO 로. 비었거나 읽을 수 없으면 null. */
export function fromDatetimeLocal(value: string): string | null {
  if (value.trim() === '') return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

export function formFromEvent(event: EventRow): EventForm {
  return {
    title: event.title,
    description: event.description,
    questions: event.questions,
    deadline: toDatetimeLocal(event.deadline),
    capacity: event.capacity === null ? '' : String(event.capacity),
  }
}

export function validateEventForm(form: EventForm): Record<string, string> {
  const errors: Record<string, string> = {}
  const title = form.title.trim()
  if (title === '') errors.title = '행사 이름을 적어 주세요'
  else if (title.length > MAX_TITLE_LENGTH) errors.title = `행사 이름은 ${MAX_TITLE_LENGTH}자까지예요`
  if (form.capacity.trim() !== '' && !/^[1-9]\d*$/.test(form.capacity.trim())) {
    errors.capacity = '정원은 1 이상의 정수로 적거나 비워 주세요'
  }
  if (form.deadline.trim() !== '' && fromDatetimeLocal(form.deadline) === null) {
    errors.deadline = '마감 시각을 확인해 주세요'
  }
  return errors
}

export function toSavePayload(form: EventForm, orgUnitId: string, eventId?: string): SavePayload {
  const questions = form.questions.map((q) =>
    cleanOptionCapacity(
      q.options ? { ...q, label: q.label.trim(), options: q.options.map((o) => o.trim()) } : { ...q, label: q.label.trim() },
    ),
  )
  const payload: SavePayload = {
    orgUnitId,
    title: form.title.trim(),
    description: form.description.trim(),
    questions,
    deadline: fromDatetimeLocal(form.deadline),
    capacity: form.capacity.trim() === '' ? null : Number(form.capacity.trim()),
  }
  return eventId ? { id: eventId, ...payload } : payload
}
