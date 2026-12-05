import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { buildWorkbookBytes } from './workbook'

describe('buildWorkbookBytes', () => {
  it('writes one worksheet per sheet that reads back with Korean text', async () => {
    const bytes = await buildWorkbookBytes([
      { name: '명단', rows: [['교구', '이름'], ['소망', '가나다']] },
      { name: '둘째', rows: [['=1+1']] },
    ])
    const book = XLSX.read(bytes, { type: 'array' })
    expect(book.SheetNames).toEqual(['명단', '둘째'])
    expect(XLSX.utils.sheet_to_json(book.Sheets['명단'], { header: 1 })).toEqual([['교구', '이름'], ['소망', '가나다']])
    // 수식처럼 보이는 글자는 수식이 아니라 글자로 저장된다.
    expect(book.Sheets['둘째'].A1.t).toBe('s')
    expect(book.Sheets['둘째'].A1.f).toBeUndefined()
  })
})
