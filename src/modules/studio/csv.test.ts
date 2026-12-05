import { describe, expect, it } from 'vitest'
import { CSV_BOM, toCsv } from './csv'
import type { SheetData } from './types'

const sheet = (rows: SheetData['rows'], name = '시트'): SheetData => ({ name, rows })

describe('toCsv', () => {
  it('starts with a BOM so Excel reads UTF-8 Korean', () => {
    expect(toCsv([sheet([['가']])]).startsWith(CSV_BOM)).toBe(true)
    expect(CSV_BOM).toBe('﻿')
  })
  it('joins cells with commas and rows with CRLF', () => {
    expect(toCsv([sheet([['교구', '인원'], ['소망', 3]])])).toBe(`${CSV_BOM}교구,인원\r\n소망,3`)
  })
  it('quotes cells holding commas, quotes or line breaks', () => {
    const csv = toCsv([sheet([['a,b', 'say "hi"', 'x\ny', 'z\rw']])])
    expect(csv).toBe(`${CSV_BOM}"a,b","say ""hi""","x\ny","z\rw"`)
  })
  it('puts a blank line and the sheet name between several sheets', () => {
    const csv = toCsv([sheet([['a']], '첫째'), sheet([['b']], '둘째')])
    expect(csv).toBe(`${CSV_BOM}a\r\n\r\n[둘째]\r\nb`)
  })
  it('returns only the BOM for no sheets', () => {
    expect(toCsv([])).toBe(CSV_BOM)
  })
  it('does not change its input', () => {
    const input = [Object.freeze(sheet([Object.freeze(['a,b'])] as never))]
    const copy = JSON.stringify(input)
    toCsv(input)
    expect(JSON.stringify(input)).toBe(copy)
  })
})
