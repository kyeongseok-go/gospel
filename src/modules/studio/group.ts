// 신청 행을 교구별·선택지별로 묶는다. 입력은 바꾸지 않는다.
import type { Question, RegistrationRow, RegistrationStatus } from '../forms/types'
import { hasOptions } from '../forms/questions'

export type ActiveStatus = Exclude<RegistrationStatus, 'cancelled'>

export interface DistrictMember {
  name: string
  status: ActiveStatus
}

export interface DistrictGroup {
  districtId: string
  name: string
  registered: number
  waitlist: number
  members: DistrictMember[]
}

const isActive = (row: RegistrationRow): row is RegistrationRow & { status: ActiveStatus } => row.status !== 'cancelled'

/** 취소를 뺀 신청자를 교구별로 묶는다. 교구 순서는 서버가 준 순서(처음 나온 순)다. */
export function groupByDistrict(rows: readonly RegistrationRow[]): DistrictGroup[] {
  const groups = new Map<string, DistrictGroup>()
  for (const row of rows.filter(isActive)) {
    const group = groups.get(row.district_id) ?? {
      districtId: row.district_id,
      name: row.district_name,
      registered: 0,
      waitlist: 0,
      members: [],
    }
    groups.set(row.district_id, {
      ...group,
      registered: group.registered + (row.status === 'registered' ? 1 : 0),
      waitlist: group.waitlist + (row.status === 'waitlist' ? 1 : 0),
      members: [...group.members, { name: row.name, status: row.status }],
    })
  }
  return [...groups.values()]
}

export interface ChoiceMember {
  name: string
  districtName: string
  status: ActiveStatus
}

export interface ChoiceGroup {
  option: string
  members: ChoiceMember[]
}

export const UNANSWERED_LABEL = '선택 안 함'
const TRANSPORT_LABEL = /호차|하차/

export function choiceQuestions(questions: readonly Question[]): Question[] {
  return questions.filter((q) => hasOptions(q.type))
}

/** 배정표의 기준 질문. 고른 id → 라벨에 호차·하차 → 첫 선택형 질문 순으로 정한다. */
export function pickChoiceQuestion(questions: readonly Question[], wantedId: string | undefined): Question | null {
  const candidates = choiceQuestions(questions)
  return (
    candidates.find((q) => q.id === wantedId) ??
    candidates.find((q) => TRANSPORT_LABEL.test(q.label)) ??
    candidates[0] ??
    null
  )
}

function picksOf(row: RegistrationRow, questionId: string): string[] {
  const value = row.answers[questionId]
  if (value === undefined || value === '') return []
  return (Array.isArray(value) ? value : [String(value)]).filter((v) => v !== '')
}

/** 선택지별 탑승 명단. 선택지 순서를 지키고, 비어 있어도 넣는다. 사라진 선택지와 미응답은 뒤에 붙인다. */
export function groupByChoice(rows: readonly RegistrationRow[], question: Question): ChoiceGroup[] {
  const declared = question.options ?? []
  const buckets = new Map<string, ChoiceMember[]>(declared.map((option) => [option, []]))
  const unanswered: ChoiceMember[] = []

  for (const row of rows.filter(isActive)) {
    const member: ChoiceMember = { name: row.name, districtName: row.district_name, status: row.status }
    const picks = picksOf(row, question.id)
    if (picks.length === 0) unanswered.push(member)
    for (const pick of picks) buckets.set(pick, [...(buckets.get(pick) ?? []), member])
  }

  const groups = [...buckets].map(([option, members]) => ({ option, members }))
  return unanswered.length > 0 ? [...groups, { option: UNANSWERED_LABEL, members: unanswered }] : groups
}
