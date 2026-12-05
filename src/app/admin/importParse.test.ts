import { describe, expect, it } from 'vitest'
import {
  autoLinkSheets, canInclude, cellText, classifyRows, defaultIncluded, guessMapping, lastFour, looksLikeHeader,
  matchCell, parseColumnRows, parseTabSheet, summarize, toGrid, toPayload,
} from './importParse'
import type { CellOption, ExistingName, RawImportRow } from './types'

const CELLS: CellOption[] = [
  { id: 'c-a1', name: '1구역', parentName: '가교구' },
  { id: 'c-b1', name: '1구역', parentName: '나교구' },
  { id: 'c-b2', name: '2구역', parentName: '나교구' },
  { id: 'c-b3', name: '새벽', parentName: '나교구' },
]

describe('cellText / lastFour / toGrid', () => {
  it('trims strings and stringifies numbers, null and dates', () => {
    expect(cellText('  가온  ')).toBe('가온')
    expect(cellText(1234)).toBe('1234')
    expect(cellText(null)).toBe('')
    expect(cellText(undefined)).toBe('')
    expect(cellText('가   온')).toBe('가 온')
  })
  it('keeps the last four digits of a phone number', () => {
    expect(lastFour('(02) 555-5678')).toBe('5678')
    expect(lastFour('5678')).toBe('5678')
    expect(lastFour(5678)).toBe('5678')
  })
  it('returns empty when there are fewer than four digits', () => {
    expect(lastFour('12')).toBe('')
    expect(lastFour('')).toBe('')
  })
  it('turns a raw sheet into a trimmed text grid without mutating it', () => {
    const raw = [[' a ', 1], [], [null, 'b']]
    const grid = toGrid(raw)
    expect(grid).toEqual([['a', '1'], [], ['', 'b']])
    expect(raw[0][0]).toBe(' a ')
  })
})

describe('guessMapping / looksLikeHeader', () => {
  it('finds columns by their header words', () => {
    expect(guessMapping(['번호', '성명', '직분', '소속 구역', '휴대전화'])).toEqual({ name: 1, category: 2, unit: 3, phone: 4 })
  })
  it('uses -1 for missing columns', () => {
    expect(guessMapping(['이름'])).toEqual({ name: 0, category: -1, unit: -1, phone: -1 })
  })
  it('detects a header row', () => {
    expect(looksLikeHeader(['직분', '성명'])).toBe(true)
    expect(looksLikeHeader(['집사', '가온'])).toBe(false)
    expect(looksLikeHeader([])).toBe(false)
  })
})

describe('matchCell', () => {
  it('matches a unique cell name', () => {
    expect(matchCell('2구역', CELLS)?.id).toBe('c-b2')
    expect(matchCell(' 새벽 ', CELLS)?.id).toBe('c-b3')
  })
  it('refuses an ambiguous name', () => {
    expect(matchCell('1구역', CELLS)).toBeNull()
  })
  it('disambiguates with the parent name', () => {
    expect(matchCell('나교구 1구역', CELLS)?.id).toBe('c-b1')
    expect(matchCell('가교구/1구역', CELLS)?.id).toBe('c-a1')
  })
  it('returns null for empty or unknown text', () => {
    expect(matchCell('', CELLS)).toBeNull()
    expect(matchCell('없는곳', CELLS)).toBeNull()
  })
})

describe('autoLinkSheets', () => {
  it('links sheets whose names match a unique cell, others to null', () => {
    expect(autoLinkSheets(['2구역', '1구역', '메모'], CELLS)).toEqual({ '2구역': 'c-b2', '1구역': null, 메모: null })
  })
  it('does not link two sheets to the same cell', () => {
    expect(autoLinkSheets(['2구역', ' 2구역'], CELLS)).toEqual({ '2구역': 'c-b2', ' 2구역': null })
  })
})

describe('parseColumnRows', () => {
  const grid = [
    ['성명', '구분', '구역', '전화'],
    ['가온', '실원', '2구역', '(02) 555-2222'],
    ['', '', '', ''],
    ['나솔', '', '새벽', ''],
  ]
  it('maps columns, skips the header and empty rows', () => {
    const rows = parseColumnRows(grid, { name: 0, category: 1, unit: 2, phone: 3 }, true, 'Sheet1')
    expect(rows).toEqual([
      { name: '가온', category: '실원', unitName: '2구역', phoneLast4: '2222', source: 'Sheet1 2행' },
      { name: '나솔', category: '', unitName: '새벽', phoneLast4: '', source: 'Sheet1 4행' },
    ])
  })
  it('keeps the first row as data when there is no header', () => {
    const rows = parseColumnRows([['가온', '2구역']], { name: 0, category: -1, unit: 1, phone: -1 }, false, 'S')
    expect(rows).toHaveLength(1)
    expect(rows[0].source).toBe('S 1행')
  })
  it('presets the cell when there is no unit column', () => {
    const rows = parseColumnRows([['가온']], { name: 0, category: -1, unit: -1, phone: -1 }, false, 'S', 'c-b2')
    expect(rows[0].cellId).toBe('c-b2')
  })
  it('keeps rows with a missing name so they can be flagged', () => {
    const rows = parseColumnRows([['', '실원']], { name: 0, category: 1, unit: -1, phone: -1 }, false, 'S')
    expect(rows[0].name).toBe('')
  })
  it('does not mutate the grid', () => {
    const copy = JSON.stringify(grid)
    parseColumnRows(grid, { name: 0, category: 1, unit: 2, phone: 3 }, true, 'S')
    expect(JSON.stringify(grid)).toBe(copy)
  })
})

describe('parseTabSheet', () => {
  it('reads 직분 | 성명 and skips a header row', () => {
    const rows = parseTabSheet([['직분', '성명'], ['집사', '가온'], ['', '나솔']], '2구역', 'c-b2')
    expect(rows.map((r) => [r.category, r.name, r.cellId, r.unitName])).toEqual([
      ['집사', '가온', 'c-b2', '2구역'],
      ['', '나솔', 'c-b2', '2구역'],
    ])
    expect(rows[0].source).toBe('2구역 2행')
  })
  it('leaves cellId unset for an unlinked sheet', () => {
    expect(parseTabSheet([['집사', '가온']], '메모', null)[0].cellId).toBeUndefined()
  })
  it('treats a single-column sheet as names only', () => {
    expect(parseTabSheet([['가온'], ['나솔']], 'S', 'c')).toHaveLength(2)
    expect(parseTabSheet([['가온']], 'S', 'c')[0]).toMatchObject({ name: '가온', category: '' })
  })
  it('skips fully empty rows', () => {
    expect(parseTabSheet([['', ''], ['집사', '가온']], 'S', 'c')).toHaveLength(1)
  })
})

describe('classifyRows', () => {
  const raw = (name: string, unitName: string, extra: Partial<RawImportRow> = {}): RawImportRow => ({
    name, category: '', unitName, phoneLast4: '', source: 's', ...extra,
  })
  const existing: ExistingName[] = [
    { name: '가온', unitName: '2구역' },
    { name: '다빛', unitName: '새벽' },
  ]

  it('marks a fresh person as new', () => {
    expect(classifyRows([raw('라솔', '2구역')], CELLS, existing)[0]).toMatchObject({ status: 'new', cellId: 'c-b2', cellName: '2구역' })
  })
  it('marks the same name in the same cell as exists', () => {
    expect(classifyRows([raw('가온', '2구역')], CELLS, existing)[0].status).toBe('exists')
  })
  it('marks the same name in another cell as homonym', () => {
    expect(classifyRows([raw('가온', '새벽')], CELLS, existing)[0].status).toBe('homonym')
  })
  it('marks a second identical row in the file as dupInFile', () => {
    const out = classifyRows([raw('라솔', '2구역'), raw('라솔', '2구역')], CELLS, existing)
    expect(out.map((r) => r.status)).toEqual(['new', 'dupInFile'])
  })
  it('marks the same name in a different cell within the file as homonym', () => {
    const out = classifyRows([raw('라솔', '2구역'), raw('라솔', '새벽')], CELLS, existing)
    expect(out.map((r) => r.status)).toEqual(['new', 'homonym'])
  })
  it('tells apart same-named cells of different districts within the file', () => {
    const out = classifyRows([raw('라솔', '가교구 1구역'), raw('라솔', '나교구 1구역'), raw('라솔', '나교구 1구역')], CELLS, [])
    expect(out.map((r) => r.status)).toEqual(['new', 'homonym', 'dupInFile'])
  })
  it('marks an unknown or ambiguous cell as noCell', () => {
    expect(classifyRows([raw('라솔', '없는곳')], CELLS, [])[0]).toMatchObject({ status: 'noCell', cellId: null })
    expect(classifyRows([raw('라솔', '1구역')], CELLS, [])[0].status).toBe('noCell')
  })
  it('marks an empty name as noName and a very long name as tooLong', () => {
    expect(classifyRows([raw('', '2구역')], CELLS, [])[0].status).toBe('noName')
    expect(classifyRows([raw('가'.repeat(31), '2구역')], CELLS, [])[0].status).toBe('tooLong')
  })
  it('prefers a preset cellId over name matching', () => {
    expect(classifyRows([raw('라솔', '1구역', { cellId: 'c-a1' })], CELLS, [])[0]).toMatchObject({ status: 'new', cellId: 'c-a1', cellName: '1구역' })
  })
  it('ignores a preset cellId that is not among the cells', () => {
    expect(classifyRows([raw('라솔', 'x', { cellId: 'zzz' })], CELLS, [])[0].status).toBe('noCell')
  })
  it('compares names ignoring surrounding and repeated spaces', () => {
    expect(classifyRows([raw(' 가온 ', '2구역')], CELLS, existing)[0].status).toBe('exists')
  })
  it('numbers rows in input order', () => {
    expect(classifyRows([raw('a1', '2구역'), raw('a2', '2구역')], CELLS, []).map((r) => r.key)).toEqual([0, 1])
  })
  it('does not mutate inputs', () => {
    const input = [raw('라솔', '2구역')]
    const copy = JSON.stringify(input)
    classifyRows(input, CELLS, existing)
    expect(JSON.stringify(input)).toBe(copy)
  })
})

describe('inclusion helpers', () => {
  it('includes new and homonym rows by default only', () => {
    expect(defaultIncluded('new')).toBe(true)
    expect(defaultIncluded('homonym')).toBe(true)
    expect(defaultIncluded('exists')).toBe(false)
    expect(defaultIncluded('dupInFile')).toBe(false)
    expect(defaultIncluded('noCell')).toBe(false)
  })
  it('lets the user include exists/dupInFile but never rows without a cell or name', () => {
    expect(canInclude('exists')).toBe(true)
    expect(canInclude('dupInFile')).toBe(true)
    expect(canInclude('noCell')).toBe(false)
    expect(canInclude('noName')).toBe(false)
    expect(canInclude('tooLong')).toBe(false)
  })
  it('builds the rpc payload from included rows only', () => {
    const rows = classifyRows(
      [
        { name: '라솔', category: '집사', unitName: '2구역', phoneLast4: '1234', source: 's' },
        { name: '마빛', category: '', unitName: '2구역', phoneLast4: '', source: 's' },
        { name: '바온', category: '', unitName: '없음', phoneLast4: '', source: 's' },
      ],
      CELLS,
      [],
    )
    expect(toPayload(rows, new Set([0, 2]))).toEqual([{ cellId: 'c-b2', name: '라솔', category: '집사', phoneLast4: '1234' }])
  })
  it('counts rows by status', () => {
    const rows = classifyRows(
      [
        { name: '라솔', category: '', unitName: '2구역', phoneLast4: '', source: 's' },
        { name: '', category: '', unitName: '2구역', phoneLast4: '', source: 's' },
      ],
      CELLS,
      [],
    )
    expect(summarize(rows)).toMatchObject({ new: 1, noName: 1, exists: 0 })
  })
})
