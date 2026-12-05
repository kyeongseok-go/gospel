import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { decodeCsv, readWorkbook } from './readWorkbook'

function xlsxBytes(sheets: Record<string, unknown[][]>): ArrayBuffer {
  const book = XLSX.utils.book_new()
  for (const [name, aoa] of Object.entries(sheets)) XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(aoa), name)
  return XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
}

const bufferOf = (text: string): ArrayBuffer => new TextEncoder().encode(text).buffer as ArrayBuffer

describe('readWorkbook', () => {
  it('reads every sheet of an xlsx file as a text grid', async () => {
    const bytes = xlsxBytes({ '1구역': [['직분', '성명'], ['집사', '가온']], '2구역': [['권사', '나솔']] })
    const sheets = await readWorkbook(bytes, '명단.xlsx')
    expect(sheets.map((s) => s.name)).toEqual(['1구역', '2구역'])
    expect(sheets[0].grid).toEqual([['직분', '성명'], ['집사', '가온']])
  })

  it('reads a UTF-8 csv with BOM', async () => {
    const sheets = await readWorkbook(bufferOf('﻿성명,구역\n가온,1구역\n'), '명단.csv')
    expect(sheets).toHaveLength(1)
    expect(sheets[0].grid).toEqual([['성명', '구역'], ['가온', '1구역']])
  })

  it('rejects a file it cannot read', async () => {
    await expect(readWorkbook(new ArrayBuffer(0), '빈.xlsx')).rejects.toThrow()
  })
})

describe('decodeCsv', () => {
  it('falls back to euc-kr when the bytes are not valid utf-8', () => {
    // '가' in EUC-KR = B0 A1
    expect(decodeCsv(new Uint8Array([0xb0, 0xa1, 0x2c, 0x61]).buffer as ArrayBuffer)).toBe('가,a')
  })
  it('drops the BOM', () => {
    expect(decodeCsv(bufferOf('﻿a,b'))).toBe('a,b')
  })
})
