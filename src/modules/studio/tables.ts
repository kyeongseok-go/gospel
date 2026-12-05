// 템플릿 데이터를 시트(엑셀·CSV 행)로 바꾼다. 시트마다 제목 · 기준 시각 · 빈 줄 · 머리글 순서다.
import type { PivotTable } from '../attendance/pivot'
import { toOptionGroups } from '../forms/summary'
import type { EventSummary, Question } from '../forms/types'
import { safeSheetName } from './format'
import type { ChoiceGroup, DistrictGroup } from './group'
import type { Cell, SheetData } from './types'

const STATUS_TEXT = { registered: '신청', waitlist: '대기' } as const

function sheet(name: string, title: string, stamp: string, header: Cell[], body: Cell[][]): SheetData {
  return { name: safeSheetName(name), rows: [[title], [stamp], [], header, ...body] }
}

export function registrantSheets(input: { title: string; groups: readonly DistrictGroup[]; stamp: string }): SheetData[] {
  const body = input.groups.flatMap((g) => g.members.map((m): Cell[] => [g.name, m.name, STATUS_TEXT[m.status]]))
  return [sheet('신청자 명단', `신청자 명단 · ${input.title}`, input.stamp, ['교구', '이름', '상태'], body)]
}

export function boardSheets(input: {
  summary: EventSummary
  questions: readonly Question[]
  stamp: string
}): SheetData[] {
  const { summary, questions, stamp } = input
  const sum = (pick: 'registered' | 'waitlist') => summary.byDistrict.reduce((total, d) => total + d[pick], 0)
  const districts = summary.byDistrict.map((d): Cell[] => [d.name, d.registered, d.waitlist])
  const title = `신청 현황 · ${summary.title}`
  const sheets = [sheet('교구별 인원', title, stamp, ['교구', '신청', '대기'], [...districts, ['합계', sum('registered'), sum('waitlist')]])]
  const options = toOptionGroups(summary.byOption, questions).flatMap((g) =>
    g.rows.map((r): Cell[] => [g.label, r.option, r.count]),
  )
  return options.length === 0
    ? sheets
    : [...sheets, sheet('선택지별 인원', title, stamp, ['질문', '선택지', '인원'], options)]
}

export function weekSheets(input: { title: string; table: PivotTable; stamp: string }): SheetData[] {
  const { table } = input
  const header: Cell[] = [
    '교구',
    ...table.services.flatMap((s): Cell[] => [`${s.name} 현장`, `${s.name} 온라인`]),
    '합계 현장',
    '합계 온라인',
  ]
  const body = table.rows.map((row): Cell[] => [
    row.districtName,
    ...table.services.flatMap((s): Cell[] => [row.cells[s.id].onsite, row.cells[s.id].online]),
    row.total.onsite,
    row.total.online,
  ])
  const total: Cell[] = [
    '합계',
    ...table.services.flatMap((s): Cell[] => [table.columnTotals[s.id].onsite, table.columnTotals[s.id].online]),
    table.grandTotal.onsite,
    table.grandTotal.online,
  ]
  return [sheet('주간 출석', input.title, input.stamp, header, [...body, total])]
}

export function boardingSheets(input: {
  title: string
  questionLabel: string
  groups: readonly ChoiceGroup[]
  stamp: string
}): SheetData[] {
  const body = input.groups.flatMap((g): Cell[][] =>
    g.members.length === 0
      ? [[g.option, '', '', '']]
      : g.members.map((m): Cell[] => [g.option, m.districtName, m.name, STATUS_TEXT[m.status]]),
  )
  const title = `배정표 · ${input.title} (${input.questionLabel})`
  return [sheet('배정표', title, input.stamp, ['선택지', '교구', '이름', '상태'], body)]
}
