// 신청자 명단 → 시트(엑셀·CSV). studio 의 시트 모양(제목·기준 시각·빈 줄·머리글)을 따른다.
import { safeSheetName } from '../studio/format'
import type { Cell, SheetData } from '../studio/types'
import { formatAnswers, matchLabel, statusLabel } from './summary'
import type { Question, RegistrationRow } from './types'

export interface RegistrationSheetInput {
  title: string
  stamp: string
  questions: readonly Question[]
  rows: readonly RegistrationRow[]
}

export function registrationSheet({ title, stamp, questions, rows }: RegistrationSheetInput): SheetData {
  const header: Cell[] = ['교구', '이름', '상태', '명단 대조', '회비', ...questions.map((q) => q.label)]
  const answerText = (question: Question, row: RegistrationRow): string =>
    formatAnswers([question], row.answers)[0]?.text ?? ''
  const body = rows.map(
    (row): Cell[] => [
      row.district_name,
      row.name,
      statusLabel(row.status),
      matchLabel(row.match).text,
      row.paid ? '냈음' : '안 냄',
      ...questions.map((q) => answerText(q, row)),
    ],
  )
  return { name: safeSheetName('신청자 명단'), rows: [[`신청자 명단 · ${title}`], [stamp], [], header, ...body] }
}
