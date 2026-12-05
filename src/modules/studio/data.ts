// 화면이 불러온 데이터 한 덩어리와, 그것을 시트·이름으로 바꾸는 순수 함수.
import type { PivotTable } from '../attendance/pivot'
import { formatDateLabel } from '../attendance/texts'
import type { EventRow, EventSummary, Question } from '../forms/types'
import type { ChoiceGroup, DistrictGroup } from './group'
import { boardingSheets, boardSheets, registrantSheets, weekSheets } from './tables'
import type { SheetData } from './types'

export type StudioData =
  | { kind: 'registrants'; event: EventRow; groups: DistrictGroup[] }
  | { kind: 'board'; event: EventRow; summary: EventSummary }
  | { kind: 'week'; sunday: string; table: PivotTable }
  | { kind: 'boarding'; event: EventRow; question: Question | null; questions: Question[]; groups: ChoiceGroup[]; assignedLabel?: string }
  | { kind: 'poster'; event: EventRow; link: string }

const weekLabel = (sunday: string): string => `${formatDateLabel(sunday)} 주`

/** 파일 이름에 넣는 이름표: 행사 제목 또는 주차 */
export function labelOf(data: StudioData): string {
  return data.kind === 'week' ? weekLabel(data.sunday) : data.event.title
}

/** 시트 제목에 넣는 이름 */
export function tableTitleOf(data: StudioData): string {
  return data.kind === 'week' ? `${formatDateLabel(data.sunday)} 주간 출석 보고` : data.event.title
}

/** 표 템플릿의 시트들. 포스터는 표가 아니라서 비어 있다. */
export function sheetsOf(data: StudioData, stamp: string): SheetData[] {
  switch (data.kind) {
    case 'registrants':
      return registrantSheets({ title: data.event.title, groups: data.groups, stamp })
    case 'board':
      return boardSheets({ summary: data.summary, questions: data.event.questions, stamp })
    case 'week':
      return weekSheets({ title: tableTitleOf(data), table: data.table, stamp })
    case 'boarding':
      if (data.assignedLabel) return boardingSheets({ title: data.event.title, questionLabel: data.assignedLabel, groups: data.groups, stamp })
      return data.question
        ? boardingSheets({ title: data.event.title, questionLabel: data.question.label, groups: data.groups, stamp })
        : []
    case 'poster':
      return []
  }
}
