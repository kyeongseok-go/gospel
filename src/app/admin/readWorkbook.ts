import { toGrid } from './importParse'

export interface SheetData {
  name: string
  grid: string[][]
}

/** CSV 바이트를 글로. UTF-8 이 아니면 EUC-KR(옛 엑셀 CSV)로 다시 읽고, BOM 은 뗀다. */
export function decodeCsv(bytes: ArrayBuffer): string {
  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder('euc-kr').decode(bytes)
  }
  return text.replace(/^﻿/, '')
}

/** 엑셀(.xlsx/.xls)·CSV 파일 바이트를 시트별 글 격자로 읽는다. SheetJS 는 쓸 때만 불러온다. */
export async function readWorkbook(bytes: ArrayBuffer, fileName: string): Promise<SheetData[]> {
  if (bytes.byteLength === 0) throw new Error('빈 파일이에요.')
  const XLSX = await import('xlsx')
  const isCsv = /\.csv$/i.test(fileName)
  const book = isCsv ? XLSX.read(decodeCsv(bytes), { type: 'string' }) : XLSX.read(bytes, { type: 'array' })
  if (book.SheetNames.length === 0) throw new Error('읽을 수 있는 시트가 없어요.')
  return book.SheetNames.map((name) => {
    const raw = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[name], { header: 1, raw: false, defval: '', blankrows: false })
    return { name, grid: toGrid(raw) }
  })
}
