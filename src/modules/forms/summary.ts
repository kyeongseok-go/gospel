import type { Answers, EventSummary, MatchState, OptionCount, Question, RegistrationStatus } from './types'
import { hasOptions } from './questions'

export interface DistrictTable {
  rows: EventSummary['byDistrict']
  totalRegistered: number
  totalWaitlist: number
  /** 정원이 없으면 null. 넘치면 0. */
  seatsLeft: number | null
}

export function toDistrictRows(summary: EventSummary): DistrictTable {
  const totalRegistered = summary.byDistrict.reduce((sum, d) => sum + d.registered, 0)
  const totalWaitlist = summary.byDistrict.reduce((sum, d) => sum + d.waitlist, 0)
  const seatsLeft = summary.capacity === null ? null : Math.max(0, summary.capacity - totalRegistered)
  return { rows: summary.byDistrict, totalRegistered, totalWaitlist, seatsLeft }
}

export interface OptionGroup {
  questionId: string
  label: string
  rows: { option: string; count: number; capacity?: number }[]
}

/** 선택형 질문마다 선택지별 인원. 0 명인 선택지도 넣고, 사라진 선택지의 응답은 뒤에 덧붙인다. */
export function toOptionGroups(byOption: readonly OptionCount[], questions: readonly Question[]): OptionGroup[] {
  return questions
    .filter((q) => hasOptions(q.type))
    .map((question) => {
      const counts = new Map(byOption.filter((o) => o.questionId === question.id).map((o) => [o.option, o.count]))
      const declared = question.options ?? []
      const extras = [...counts.keys()].filter((option) => !declared.includes(option))
      return {
        questionId: question.id,
        label: question.label,
        rows: [...declared, ...extras].map((option) => {
          const capacity = question.optionCapacity?.[option]
          const row = { option, count: counts.get(option) ?? 0 }
          return capacity === undefined ? row : { ...row, capacity }
        }),
      }
    })
}

export interface AnswerLine {
  label: string
  text: string
}

export function formatAnswers(questions: readonly Question[], answers: Answers): AnswerLine[] {
  return questions.flatMap((question) => {
    const value = answers[question.id]
    if (value === undefined || value === null || value === '') return []
    return [{ label: question.label, text: Array.isArray(value) ? value.join(', ') : String(value) }]
  })
}

export function formatAsOf(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '기준 시각 -'
  const pad = (n: number) => String(n).padStart(2, '0')
  return `기준 시각 ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

const STATUS_LABELS: Readonly<Record<RegistrationStatus, string>> = {
  registered: '신청',
  waitlist: '대기',
  cancelled: '취소',
}

export function statusLabel(status: RegistrationStatus): string {
  return STATUS_LABELS[status]
}

export function matchLabel(match: MatchState): { text: string; tone: 'ok' | 'warn' } {
  if (match === 'matched') return { text: '명단 일치', tone: 'ok' }
  if (match === 'unlisted') return { text: '명단에 없음', tone: 'warn' }
  return { text: '동명이인 확인', tone: 'warn' }
}

const SUMMARY_OFF_TEXT = '현황판 링크가 꺼져 있어요. 행사를 연 분에게 다시 열어 달라고 부탁해 주세요'

/** 집계 화면의 서버 오류를 알아듣기 쉬운 문구로. 서버는 꺼진 현황판을 '권한' 오류로 거절한다. */
export function summaryErrorText(message: string): string {
  return message.includes('권한') ? SUMMARY_OFF_TEXT : message
}
