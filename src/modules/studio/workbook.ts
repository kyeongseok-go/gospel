// 시트 → .xlsx 바이트. SheetJS 는 쓸 때만 내려받는다(처음 화면 번들에 넣지 않는다).
import { safeSheetName } from './format'
import type { SheetData } from './types'

export async function buildWorkbookBytes(sheets: readonly SheetData[]): Promise<Uint8Array> {
  const XLSX = await import('xlsx')
  const book = XLSX.utils.book_new()
  for (const sheet of sheets) {
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(sheet.rows.map((row) => [...row])), safeSheetName(sheet.name))
  }
  return new Uint8Array(XLSX.write(book, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer)
}
