import { describe, expect, it } from 'vitest'
import { labelOf, sheetsOf, tableTitleOf, type StudioData } from './data'
import { pivotWeekReport } from '../attendance/pivot'
import type { EventRow } from '../forms/types'

const STAMP = '기준 시각 2026-12-06 14:07'
const event: EventRow = { id: 'e1', org_unit_id: 'u1', title: '성령대망회', description: '', questions: [], deadline: null, capacity: null }
const week = (): StudioData => ({
  kind: 'week',
  sunday: '2026-12-06',
  table: pivotWeekReport([
    { district_id: 'd1', district_name: '소망', service_type_id: 's1', service_name: '주일', onsite: 1, online: 2 },
  ]),
})

describe('sheetsOf', () => {
  it('makes sheets for every table template and none for the poster', () => {
    expect(sheetsOf({ kind: 'registrants', event, groups: [] }, STAMP)).toHaveLength(1)
    expect(sheetsOf({ kind: 'boarding', event, question: null, questions: [], groups: [] }, STAMP)).toEqual([])
    expect(sheetsOf({ kind: 'poster', event, link: 'x' }, STAMP)).toEqual([])
    expect(sheetsOf(week(), STAMP)[0].rows[0][0]).toBe('12/6(일) 주간 출석 보고')
  })
  it('boards the summary and the boarding list', () => {
    const summary = { title: 't', capacity: null, asOf: '', byDistrict: [], byOption: [] }
    expect(sheetsOf({ kind: 'board', event, summary }, STAMP)[0].name).toBe('교구별 인원')
    const q = { id: 'q', type: 'choice' as const, label: '귀가', options: ['1호차'] }
    expect(sheetsOf({ kind: 'boarding', event, question: q, questions: [q], groups: [] }, STAMP)[0].name).toBe('배정표')
  })
})

describe('labelOf', () => {
  it('uses the event title or the week label', () => {
    expect(labelOf({ kind: 'poster', event, link: 'x' })).toBe('성령대망회')
    expect(labelOf(week())).toBe('12/6(일) 주')
  })
})

describe('tableTitleOf', () => {
  it('names the sheet title for the week report', () => {
    expect(tableTitleOf(week())).toBe('12/6(일) 주간 출석 보고')
  })
  it('falls back to the event title for event templates', () => {
    expect(tableTitleOf({ kind: 'poster', event, link: 'x' })).toBe('성령대망회')
  })
  it('uses the assigned label for the boarding sheet when manual groups exist', () => {
    const sheets = sheetsOf({ kind: 'boarding', event, question: null, questions: [], groups: [], assignedLabel: '차량' }, STAMP)
    expect(sheets[0].rows[0][0]).toContain('(차량)')
  })
})
