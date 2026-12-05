import { describe, expect, it } from 'vitest'
import { buildReportForms, buildReportText } from './reportForm'
import type { WeekReportRow } from './types'

const r = (d: string, s: string, onsite: number, online: number): WeekReportRow => ({
  district_id: d,
  district_name: d,
  service_type_id: s,
  service_name: s,
  onsite,
  online,
})

const rows: WeekReportRow[] = [
  r('달란트', '주일 대예배', 10, 2),
  r('달란트', '주일 5부', 4, 1),
  r('달란트', '금요성령대망회', 3, 0),
  r('믿음', '주일 대예배', 6, 1),
  r('믿음', '주일 5부', 2, 3),
]

describe('buildReportForms', () => {
  it('주일 표: 대예배는 현장+온라인 합, 5부는 현장·온라인 분리, 교구 합계와 유형별 합계', () => {
    const { sunday } = buildReportForms(rows)
    expect(sunday.rows).toEqual([
      { districtId: '달란트', districtName: '달란트', values: [12, 4, 1, 17] },
      { districtId: '믿음', districtName: '믿음', values: [7, 2, 3, 12] },
    ])
    expect(sunday.totals).toEqual([19, 6, 4, 29])
  })

  it('금요 표: 없는 교구는 0, 합계 계산', () => {
    const { friday } = buildReportForms(rows)
    expect(friday.rows.map((x) => x.values)).toEqual([
      [3, 0, 3],
      [0, 0, 0],
    ])
    expect(friday.totals).toEqual([3, 0, 3])
  })

  it('특별 표: 특별예배가 없으면 null, 있으면 표', () => {
    expect(buildReportForms(rows).special).toBeNull()
    const withSpecial = buildReportForms([...rows, r('믿음', '특별예배', 5, 2)])
    expect(withSpecial.special?.rows[1].values).toEqual([5, 2, 7])
    expect(withSpecial.special?.totals).toEqual([5, 2, 7])
  })

  it('예배 이름이 없으면 0', () => {
    const { sunday } = buildReportForms([r('달란트', '금요성령대망회', 1, 1)])
    expect(sunday.totals).toEqual([0, 0, 0, 0])
  })

  it('입력 배열을 바꾸지 않는다', () => {
    const input = rows.map((x) => ({ ...x }))
    const snapshot = JSON.parse(JSON.stringify(input))
    buildReportForms(input)
    expect(input).toEqual(snapshot)
  })

  it('빈 입력이면 교구 행이 없다', () => {
    const forms = buildReportForms([])
    expect(forms.sunday.rows).toEqual([])
    expect(forms.sunday.totals).toEqual([0, 0, 0, 0])
    expect(forms.special).toBeNull()
  })
})

describe('buildReportText', () => {
  it('기준 시각·표·비고를 담는다', () => {
    const text = buildReportText({ sunday: '2026-12-06', rows, asOf: '12/6 14:07', note: '우천으로 감소' })
    expect(text).toContain('12/6(일)')
    expect(text).toContain('12/6 14:07 기준')
    expect(text).toContain('달란트 12 / 4 / 1 / 17')
    expect(text).toContain('합계 19 / 6 / 4 / 29')
    expect(text).toContain('금요성령대망회')
    expect(text).not.toContain('특별예배')
    expect(text).toContain('비고: 우천으로 감소')
  })

  it('비고가 비면 비고 줄을 넣지 않고, 특별예배가 있으면 표를 넣는다', () => {
    const text = buildReportText({ sunday: '2026-12-06', rows: [...rows, r('믿음', '특별예배', 5, 2)], asOf: 'x', note: '  ' })
    expect(text).not.toContain('비고')
    expect(text).toContain('특별예배')
  })
})
