// forms 모듈 공용 타입. 서버 RPC 응답 모양과 화면 상태를 한곳에 둔다.
export type QuestionType = 'choice' | 'multi' | 'text' | 'number' | 'date'

export interface Question {
  id: string
  type: QuestionType
  label: string
  options?: string[]
  required?: boolean
  /** 선택지별 정원(선택). 없는 선택지는 정원 없음. 서버는 jsonb 로 그대로 저장한다. */
  optionCapacity?: Record<string, number>
}

/** 입력칸이 들고 있는 원본 값. choice/text/number/date 는 문자열, multi 는 문자열 배열. */
export type DraftValue = string | string[]
export type Draft = Readonly<Record<string, DraftValue>>

/** 서버에 저장되는 값. number 질문만 숫자로 바뀐다. */
export type AnswerValue = string | string[] | number
export type Answers = Record<string, AnswerValue>

export type RegistrationStatus = 'registered' | 'waitlist' | 'cancelled'
export type EventKind = 'event' | 'reply'
export type MatchState = 'matched' | 'unlisted' | 'ambiguous'

export interface EventRow {
  id: string
  org_unit_id: string
  title: string
  description: string
  questions: Question[]
  deadline: string | null
  capacity: number | null
  /** 집계 전용 링크(/s/:id) 공개 여부. 오래된 응답에는 없을 수 있다. */
  public_summary?: boolean
  archived?: boolean
  /** 행사 일시(ISO). 없으면 미정. */
  starts_at?: string | null
  place?: string | null
  /** 정원이 차면 대기 없이 마감 */
  close_when_full?: boolean
  /** 'reply' 는 교구별 회신 받기 */
  kind?: EventKind
}

export interface District {
  id: string
  name: string
  sort: number
}

export interface DistrictCount {
  districtId: string
  name: string
  registered: number
  waitlist: number
}

export interface OptionCount {
  questionId: string
  option: string
  count: number
}

export interface EventSummary {
  title: string
  capacity: number | null
  asOf: string
  byDistrict: DistrictCount[]
  byOption: OptionCount[]
}

export interface RegistrationRow {
  id: string
  district_id: string
  district_name: string
  name: string
  answers: Answers
  status: RegistrationStatus
  match: MatchState
  paid: boolean
  created_at: string
}

export interface UnregisteredRow {
  person_id: string
  name: string
  cell_name: string
}

export type RegisterResult =
  | { ok: true; editToken: string; status: RegistrationStatus; match: MatchState }
  | { ok: false; needLast4: true }

export interface MyRegistration {
  eventId: string
  districtId: string
  name: string
  answers: Answers
  status: RegistrationStatus
}
