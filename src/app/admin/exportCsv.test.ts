import { describe, expect, it } from 'vitest'
import { csvEscape, exportFileName, exportToAoa, exportToCsv, statusLabel } from './exportCsv'
import type { ExportRow } from './types'

const ROW: ExportRow = { name: '가온', category: '실원', status: 'active', unitName: '1구역', parentName: '소망' }

describe('csvEscape', () => {
  it('leaves plain text alone', () => {
    expect(csvEscape('가온')).toBe('가온')
  })
  it('quotes commas, quotes and newlines', () => {
    expect(csvEscape('a,b')).toBe('"a,b"')
    expect(csvEscape('말 "인용"')).toBe('"말 ""인용"""')
    expect(csvEscape('줄\n바꿈')).toBe('"줄\n바꿈"')
  })
  it('defuses spreadsheet formulas', () => {
    expect(csvEscape('=SUM(A1)')).toBe("'=SUM(A1)")
    expect(csvEscape('@x')).toBe("'@x")
    expect(csvEscape('+1')).toBe("'+1")
  })
  it('turns null into an empty cell', () => {
    expect(csvEscape(null)).toBe('')
  })
})

describe('statusLabel', () => {
  it('maps known states to Korean and passes unknown through', () => {
    expect(statusLabel('active')).toBe('재적')
    expect(statusLabel('visitor')).toBe('방문')
    expect(statusLabel('graduated')).toBe('졸업')
    expect(statusLabel('left')).toBe('이탈')
    expect(statusLabel('zzz')).toBe('zzz')
  })
})

describe('exportToAoa / exportToCsv', () => {
  it('puts a Korean header first and translates status', () => {
    const aoa = exportToAoa([ROW])
    expect(aoa[0]).toEqual(['이름', '구분', '상태', '구역', '상위'])
    expect(aoa[1]).toEqual(['가온', '실원', '재적', '1구역', '소망'])
  })
  it('writes empty strings for missing category and parent', () => {
    expect(exportToAoa([{ ...ROW, category: null, parentName: null }])[1]).toEqual(['가온', '', '재적', '1구역', ''])
  })
  it('starts with a BOM and uses CRLF line breaks', () => {
    const csv = exportToCsv([ROW])
    expect(csv.startsWith('﻿이름,구분,상태,구역,상위\r\n')).toBe(true)
    expect(csv.endsWith('가온,실원,재적,1구역,소망\r\n')).toBe(true)
  })
  it('does not mutate rows', () => {
    const rows = [ROW]
    const copy = JSON.stringify(rows)
    exportToCsv(rows)
    expect(JSON.stringify(rows)).toBe(copy)
  })
})

describe('exportFileName', () => {
  it('builds a dated name without unsafe characters', () => {
    expect(exportFileName('가/스펠 선교', new Date(2026, 11, 6), 'csv')).toBe('명단-가_스펠 선교-20261206.csv')
  })
})
