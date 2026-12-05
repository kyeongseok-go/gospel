import { describe, expect, it } from 'vitest'
import { boardingSheets, boardSheets, registrantSheets, weekSheets } from './tables'
import { pivotWeekReport } from '../attendance/pivot'
import type { EventSummary, Question } from '../forms/types'
import type { ChoiceGroup, DistrictGroup } from './group'

const STAMP = '기준 시각 2026-12-06 14:07'

describe('registrantSheets', () => {
  const groups: DistrictGroup[] = [
    { districtId: 'd1', name: '소망', registered: 1, waitlist: 1, members: [{ name: '가', status: 'registered' }, { name: '나', status: 'waitlist' }] },
    { districtId: 'd2', name: '사랑', registered: 1, waitlist: 0, members: [{ name: '다', status: 'registered' }] },
  ]
  it('writes title, stamp, header and one row per person', () => {
    const [sheet] = registrantSheets({ title: '차량 신청', groups, stamp: STAMP })
    expect(sheet.rows.slice(0, 4)).toEqual([['신청자 명단 · 차량 신청'], [STAMP], [], ['교구', '이름', '상태']])
    expect(sheet.rows.slice(4)).toEqual([
      ['소망', '가', '신청'],
      ['소망', '나', '대기'],
      ['사랑', '다', '신청'],
    ])
  })
})

describe('boardSheets', () => {
  const summary: EventSummary = {
    title: '차량 신청',
    capacity: 120,
    asOf: '2026-12-06T05:00:00Z',
    byDistrict: [
      { districtId: 'd1', name: '소망', registered: 3, waitlist: 1 },
      { districtId: 'd2', name: '사랑', registered: 2, waitlist: 0 },
    ],
    byOption: [{ questionId: 'go', option: '자차', count: 2 }],
  }
  const questions: Question[] = [{ id: 'go', type: 'choice', label: '이동수단', options: ['버스', '자차'] }]

  it('makes a district sheet with totals and an option sheet', () => {
    const sheets = boardSheets({ summary, questions, stamp: STAMP })
    expect(sheets.map((s) => s.name)).toEqual(['교구별 인원', '선택지별 인원'])
    expect(sheets[0].rows.slice(3)).toEqual([['교구', '신청', '대기'], ['소망', 3, 1], ['사랑', 2, 0], ['합계', 5, 1]])
    expect(sheets[1].rows.slice(3)).toEqual([['질문', '선택지', '인원'], ['이동수단', '버스', 0], ['이동수단', '자차', 2]])
  })
  it('skips the option sheet when there are no option questions', () => {
    expect(boardSheets({ summary, questions: [], stamp: STAMP })).toHaveLength(1)
  })
  it('never prints a person name column', () => {
    const flat = JSON.stringify(boardSheets({ summary, questions, stamp: STAMP }))
    expect(flat).not.toContain('이름')
  })
})

describe('weekSheets', () => {
  const table = pivotWeekReport([
    { district_id: 'd1', district_name: '소망', service_type_id: 's1', service_name: '주일', onsite: 10, online: 2 },
    { district_id: 'd2', district_name: '사랑', service_type_id: 's1', service_name: '주일', onsite: 5, online: 1 },
  ])
  it('flattens the pivot into header, rows and a total row', () => {
    const [sheet] = weekSheets({ title: '12/6(일) 주 주간 출석 보고', table, stamp: STAMP })
    expect(sheet.rows.slice(3)).toEqual([
      ['교구', '주일 현장', '주일 온라인', '합계 현장', '합계 온라인'],
      ['소망', 10, 2, 10, 2],
      ['사랑', 5, 1, 5, 1],
      ['합계', 15, 3, 15, 3],
    ])
  })
})

describe('boardingSheets', () => {
  const groups: ChoiceGroup[] = [
    { option: '1호차', members: [{ name: '가', districtName: '소망', status: 'registered' }, { name: '나', districtName: '사랑', status: 'waitlist' }] },
    { option: '2호차', members: [] },
  ]
  it('lists every rider with the vehicle first and marks waitlist', () => {
    const [sheet] = boardingSheets({ title: '차량', questionLabel: '귀가', groups, stamp: STAMP })
    expect(sheet.rows.slice(3)).toEqual([
      ['선택지', '교구', '이름', '상태'],
      ['1호차', '소망', '가', '신청'],
      ['1호차', '사랑', '나', '대기'],
      ['2호차', '', '', ''],
    ])
  })
})
