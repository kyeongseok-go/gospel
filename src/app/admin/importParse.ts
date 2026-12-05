import type {
  CellOption, ColumnMapping, ExistingName, ImportRowPayload, ImportStatus, PreviewRow, RawImportRow,
} from './types'

export const MAX_NAME_LENGTH = 30

/** 한 칸의 값을 사람이 읽는 글로: 앞뒤 공백 제거, 연속 공백(NBSP 포함) 하나로. */
export function cellText(value: unknown): string {
  if (value === null || value === undefined) return ''
  return String(value).replace(/\s+/g, ' ').trim()
}

/** 전화번호에서 숫자만 모아 뒤 4자리. 4자리가 안 되면 빈 값. */
export function lastFour(value: unknown): string {
  const digits = cellText(value).replace(/\D/g, '')
  return digits.length >= 4 ? digits.slice(-4) : ''
}

/** SheetJS 의 시트 배열(sheet_to_json header:1)을 글 격자로. 원본은 바꾸지 않는다. */
export function toGrid(raw: readonly (readonly unknown[])[]): string[][] {
  return raw.map((row) => Array.from(row, cellText))
}

const HEADER_WORDS = {
  name: /이름|성명/,
  category: /구분|직분/,
  unit: /구역|셀|소속/,
  phone: /전화|폰|휴대|연락/,
} as const

/** 머리글 행에서 열 번호를 짐작한다. 못 찾은 열은 -1. */
export function guessMapping(header: readonly string[]): ColumnMapping {
  const find = (pattern: RegExp): number => header.findIndex((h) => pattern.test(h))
  return {
    name: find(HEADER_WORDS.name),
    category: find(HEADER_WORDS.category),
    unit: find(HEADER_WORDS.unit),
    phone: find(HEADER_WORDS.phone),
  }
}

/** 첫 행이 머리글처럼 보이는가(머리글 단어가 하나라도 있으면). */
export function looksLikeHeader(row: readonly string[]): boolean {
  return row.some((cell) => Object.values(HEADER_WORDS).some((pattern) => pattern.test(cell)))
}

const matchKey = (text: string): string => text.replace(/[\s/\\>·\-_]+/g, '')

/** 구역 이름(또는 "교구 구역")으로 구역 하나를 찾는다. 같은 이름이 여럿이면 null. */
export function matchCell(value: string, cells: readonly CellOption[]): CellOption | null {
  const key = matchKey(value)
  if (key === '') return null
  const full = cells.filter((c) => matchKey(c.parentName + c.name) === key)
  if (full.length === 1) return full[0]
  const byName = cells.filter((c) => matchKey(c.name) === key)
  return byName.length === 1 ? byName[0] : null
}

/** 시트 이름 → 구역 id(자동 이름 매칭). 같은 구역에 두 시트가 걸리면 뒤쪽은 비워 둔다. */
export function autoLinkSheets(sheetNames: readonly string[], cells: readonly CellOption[]): Record<string, string | null> {
  const used = new Set<string>()
  const out: Record<string, string | null> = {}
  for (const name of sheetNames) {
    const hit = matchCell(name, cells)
    if (hit && !used.has(hit.id)) {
      used.add(hit.id)
      out[name] = hit.id
    } else {
      out[name] = null
    }
  }
  return out
}

const at = (row: readonly string[], index: number): string => (index >= 0 ? (row[index] ?? '') : '')
const isBlank = (row: readonly string[]): boolean => row.every((c) => c === '')

/** 한 시트 + 열 매핑으로 행을 읽는다. 빈 줄은 건너뛰고, 이름이 빈 줄은 남겨 둔다(미리보기에서 표시). */
export function parseColumnRows(
  grid: readonly (readonly string[])[],
  mapping: ColumnMapping,
  hasHeader: boolean,
  sheetName: string,
  fallbackCellId?: string,
): RawImportRow[] {
  const rows: RawImportRow[] = []
  grid.forEach((row, index) => {
    if ((hasHeader && index === 0) || isBlank(row)) return
    const hasUnitColumn = mapping.unit >= 0
    rows.push({
      name: at(row, mapping.name),
      category: at(row, mapping.category),
      unitName: at(row, mapping.unit),
      phoneLast4: lastFour(at(row, mapping.phone)),
      source: `${sheetName} ${index + 1}행`,
      ...(!hasUnitColumn && fallbackCellId ? { cellId: fallbackCellId } : {}),
    })
  })
  return rows
}

/** "탭마다 구역" 시트 하나: 직분 | 성명 두 열. 열이 하나뿐이면 이름만. */
export function parseTabSheet(
  grid: readonly (readonly string[])[],
  sheetName: string,
  cellId: string | null,
): RawImportRow[] {
  const width = grid.reduce((max, row) => Math.max(max, row.length), 0)
  const [nameCol, categoryCol] = width <= 1 ? [0, -1] : [1, 0]
  const skipHeader = grid.length > 0 && looksLikeHeader(grid[0])
  const rows: RawImportRow[] = []
  grid.forEach((row, index) => {
    if ((skipHeader && index === 0) || isBlank(row)) return
    rows.push({
      name: at(row, nameCol),
      category: at(row, categoryCol),
      unitName: sheetName,
      phoneLast4: '',
      source: `${sheetName} ${index + 1}행`,
      ...(cellId ? { cellId } : {}),
    })
  })
  return rows
}

const nameKey = (name: string): string => cellText(name)

/** 미리보기용 분류. core_existing_names 결과(현재 구성원)와 파일 안의 앞선 행을 함께 비교한다. */
export function classifyRows(
  raw: readonly RawImportRow[],
  cells: readonly CellOption[],
  existing: readonly ExistingName[],
): PreviewRow[] {
  const cellById = new Map(cells.map((c) => [c.id, c]))
  const existingByName = new Map<string, Set<string>>()
  for (const e of existing) {
    const key = nameKey(e.name)
    existingByName.set(key, new Set([...(existingByName.get(key) ?? []), e.unitName]))
  }
  const seenInFile = new Map<string, Set<string>>()

  return raw.map((row, key): PreviewRow => {
    const name = nameKey(row.name)
    const cell = (row.cellId ? cellById.get(row.cellId) : undefined) ?? matchCell(row.unitName, cells)
    const base = {
      key,
      name,
      category: cellText(row.category),
      phoneLast4: row.phoneLast4,
      cellId: cell?.id ?? null,
      cellName: cell?.name ?? row.unitName,
      source: row.source,
    }
    const status = ((): ImportStatus => {
      if (name === '') return 'noName'
      if (name.length > MAX_NAME_LENGTH) return 'tooLong'
      if (!cell) return 'noCell'
      const there = existingByName.get(name)
      const before = seenInFile.get(name)
      seenInFile.set(name, new Set([...(before ?? []), cell.id]))
      // 현재 명단은 구역 이름만 알려 주므로(상위 이름 없음) 이름이 같으면 같은 구역으로 본다.
      if (there?.has(cell.name)) return 'exists'
      if (before?.has(cell.id)) return 'dupInFile'
      if (there || before) return 'homonym'
      return 'new'
    })()
    return { ...base, status }
  })
}

const DEFAULT_INCLUDED: readonly ImportStatus[] = ['new', 'homonym']
const NEVER_INCLUDABLE: readonly ImportStatus[] = ['noCell', 'noName', 'tooLong']

export const defaultIncluded = (status: ImportStatus): boolean => DEFAULT_INCLUDED.includes(status)
export const canInclude = (status: ImportStatus): boolean => !NEVER_INCLUDABLE.includes(status)

export const STATUS_TEXT: Readonly<Record<ImportStatus, string>> = {
  new: '새로 추가',
  exists: '이미 있음',
  homonym: '동명이인',
  dupInFile: '파일 안 중복',
  noCell: '구역 없음',
  noName: '이름 없음',
  tooLong: '이름 너무 김',
}

/** 선택된 행만 core_import_people 입력 모양으로. 구역이 없는 행은 항상 뺀다. */
export function toPayload(rows: readonly PreviewRow[], included: ReadonlySet<number>): ImportRowPayload[] {
  return rows.flatMap((r) =>
    included.has(r.key) && r.cellId !== null && canInclude(r.status)
      ? [{ cellId: r.cellId, name: r.name, category: r.category, phoneLast4: r.phoneLast4 }]
      : [],
  )
}

export function summarize(rows: readonly PreviewRow[]): Record<ImportStatus, number> {
  const counts: Record<ImportStatus, number> = {
    new: 0, exists: 0, homonym: 0, dupInFile: 0, noCell: 0, noName: 0, tooLong: 0,
  }
  for (const r of rows) counts[r.status] += 1
  return counts
}
