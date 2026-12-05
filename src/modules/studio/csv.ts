// 표 → CSV 글자. 엑셀이 한글을 깨뜨리지 않도록 맨 앞에 BOM 을 붙인다.
import type { Cell, SheetData } from './types'

export const CSV_BOM = '﻿'
const LINE_BREAK = '\r\n'
const NEEDS_QUOTES = /[",\r\n]/
// 엑셀이 수식으로 읽는 첫 글자. 신청자가 이름 칸에 적어 둔 수식을 막는다.
const FORMULA_START = /^[=+\-@]/

function escapeCell(cell: Cell): string {
  const text = typeof cell === 'string' && FORMULA_START.test(cell) ? `'${cell}` : String(cell)
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

const toLines = (rows: readonly (readonly Cell[])[]): string => rows.map((row) => row.map(escapeCell).join(',')).join(LINE_BREAK)

/** 시트가 여럿이면 빈 줄과 [시트 이름] 줄로 나눠 한 파일에 이어 붙인다. */
export function toCsv(sheets: readonly SheetData[]): string {
  const blocks = sheets.map((sheet, index) =>
    index === 0 ? toLines(sheet.rows) : `[${sheet.name}]${LINE_BREAK}${toLines(sheet.rows)}`,
  )
  return CSV_BOM + blocks.join(`${LINE_BREAK}${LINE_BREAK}`)
}
