import { useEffect, useMemo, useState } from 'react'
import { AdminPage, Message, type AdminContext } from './AdminPage'
import { errorText, existingNames } from './api'
import { ImportPreview } from './ImportPreview'
import { autoLinkSheets, guessMapping, looksLikeHeader, parseColumnRows, parseTabSheet } from './importParse'
import { readWorkbook, type SheetData } from './readWorkbook'
import { subtreeUnits } from './tree'
import type { CellOption, ColumnMapping, ExistingName, RawImportRow } from './types'

type Mode = 'column' | 'tabs'
const NONE = -1

function cellOptions(ctx: AdminContext): CellOption[] {
  const byId = new Map(ctx.units.map((u) => [u.id, u]))
  return subtreeUnits(ctx.units, ctx.unitId)
    .filter((u) => u.kind === 'cell' && !u.archived)
    .map((u) => ({ id: u.id, name: u.name, parentName: byId.get(u.parentId ?? '')?.name ?? '' }))
}

const cellLabel = (c: CellOption): string => `${c.parentName} ${c.name}`.trim()

function ColumnSettings({ sheet, cells, mapping, setMapping, hasHeader, setHasHeader, fallback, setFallback }: {
  sheet: SheetData
  cells: readonly CellOption[]
  mapping: ColumnMapping
  setMapping: (m: ColumnMapping) => void
  hasHeader: boolean
  setHasHeader: (v: boolean) => void
  fallback: string
  setFallback: (v: string) => void
}) {
  const width = sheet.grid.reduce((max, row) => Math.max(max, row.length), 0)
  const header = sheet.grid[0] ?? []
  const colName = (i: number) => (hasHeader && header[i] ? header[i] : `${i + 1}번째 열`)
  const cols = Array.from({ length: width }, (_, i) => i)
  const pick = (id: string, label: string, key: keyof ColumnMapping, optional: boolean) => (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={mapping[key]} onChange={(e) => setMapping({ ...mapping, [key]: Number(e.target.value) })}>
        <option value={NONE}>{optional ? '(없음)' : '(고르세요)'}</option>
        {cols.map((i) => (
          <option key={i} value={i}>
            {colName(i)}
          </option>
        ))}
      </select>
    </div>
  )
  return (
    <>
      <label className="admin-check">
        <input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} />첫 줄은 제목 줄이에요
      </label>
      <div className="admin-row-form">
        {pick('map-name', '이름 열', 'name', false)}
        {pick('map-category', '구분 열', 'category', true)}
        {pick('map-unit', '구역 열', 'unit', true)}
        {pick('map-phone', '전화 뒤 4자리 열', 'phone', true)}
      </div>
      {mapping.unit === NONE && (
        <div className="field">
          <label htmlFor="map-fallback">구역 열이 없으면 이 구역으로</label>
          <select id="map-fallback" value={fallback} onChange={(e) => setFallback(e.target.value)}>
            <option value="">(고르세요)</option>
            {cells.map((c) => (
              <option key={c.id} value={c.id}>
                {cellLabel(c)}
              </option>
            ))}
          </select>
        </div>
      )}
    </>
  )
}

function TabSettings({ sheets, cells, links, setLinks }: {
  sheets: readonly SheetData[]
  cells: readonly CellOption[]
  links: Record<string, string | null>
  setLinks: (l: Record<string, string | null>) => void
}) {
  return (
    <div className="table-wrap">
      <table className="data">
        <caption className="muted">시트와 구역 연결 (각 시트는 직분 | 성명 두 열)</caption>
        <thead>
          <tr>
            <th scope="col">시트</th>
            <th scope="col">구역</th>
          </tr>
        </thead>
        <tbody>
          {sheets.map((s) => (
            <tr key={s.name}>
              <th scope="row">{s.name}</th>
              <td>
                <select
                  className="admin-select"
                  aria-label={`${s.name} 시트의 구역`}
                  value={links[s.name] ?? ''}
                  onChange={(e) => setLinks({ ...links, [s.name]: e.target.value || null })}
                >
                  <option value="">(가져오지 않음)</option>
                  {cells.map((c) => (
                    <option key={c.id} value={c.id}>
                      {cellLabel(c)}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

const MAX_LOOKUP_NAMES = 2000

function ImportBody({ ctx }: { ctx: AdminContext }) {
  const cells = useMemo(() => cellOptions(ctx), [ctx])
  const [sheets, setSheets] = useState<SheetData[] | null>(null)
  const [fileName, setFileName] = useState('')
  const [existing, setExisting] = useState<ExistingName[]>([])
  const [error, setError] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('column')
  const [sheetName, setSheetName] = useState('')
  const [hasHeader, setHasHeader] = useState(true)
  const [mapping, setMapping] = useState<ColumnMapping>({ name: NONE, category: NONE, unit: NONE, phone: NONE })
  const [fallback, setFallback] = useState('')
  const [links, setLinks] = useState<Record<string, string | null>>({})
  const [version, setVersion] = useState(0)


  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setError(null)
    try {
      const data = await readWorkbook(await file.arrayBuffer(), file.name)
      setSheets(data)
      setFileName(file.name)
      selectSheet(data, data[0].name)
      setLinks(autoLinkSheets(data.map((s) => s.name), cells))
    } catch (err) {
      setSheets(null)
      setError(`파일을 읽지 못했어요. 엑셀(.xlsx, .xls)이나 CSV 파일인지 확인해 주세요. (${errorText(err)})`)
    }
  }

  function selectSheet(all: readonly SheetData[], name: string) {
    setSheetName(name)
    const grid = all.find((s) => s.name === name)?.grid ?? []
    const header = grid[0] ?? []
    const isHeader = looksLikeHeader(header)
    setHasHeader(isHeader)
    setMapping(isHeader ? guessMapping(header) : { name: 0, category: NONE, unit: NONE, phone: NONE })
  }

  const raw: RawImportRow[] = useMemo(() => {
    if (!sheets) return []
    if (mode === 'tabs') {
      return sheets.flatMap((s) => (s.name in links && links[s.name] ? parseTabSheet(s.grid, s.name, links[s.name]) : []))
    }
    const sheet = sheets.find((s) => s.name === sheetName)
    if (!sheet || mapping.name === NONE) return []
    return parseColumnRows(sheet.grid, mapping, hasHeader, sheet.name, fallback || undefined)
  }, [sheets, mode, links, sheetName, mapping, hasHeader, fallback])

  // 파일 안의 이름(최대 2000개)만 서버에 물어 대조한다.
  const fileNames = useMemo(
    () => [...new Set(raw.map((r) => r.name.trim()).filter((n) => n !== ''))].slice(0, MAX_LOOKUP_NAMES),
    [raw],
  )
  const namesKey = fileNames.join('\n')
  useEffect(() => {
    let alive = true
    existingNames(ctx.unitId, namesKey === '' ? [] : namesKey.split('\n'))
      .then((rows) => alive && setExisting(rows))
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [ctx.unitId, namesKey, version])

  const sheet = sheets?.find((s) => s.name === sheetName)
  return (
    <>
      <p className="muted">엑셀(.xlsx, .xls)이나 CSV 파일을 고르면 아래 미리보기에서 확인한 뒤 가져올 수 있어요. 파일은 이 기기 안에서만 읽어요.</p>
      <div className="field">
        <label htmlFor="import-file">가져올 파일</label>
        <input id="import-file" type="file" accept=".xlsx,.xls,.csv,text/csv" onChange={(e) => void onFile(e)} />
      </div>
      <Message error={error} />
      {sheets && (
        <>
          <p className="muted" role="status">
            {fileName}: 시트 {sheets.length}개 ({sheets.map((s) => s.name).join(', ')})
          </p>
          <fieldset className="field">
            <legend>가져오는 방식</legend>
            <label className="admin-check">
              <input type="radio" name="import-mode" checked={mode === 'column'} onChange={() => setMode('column')} />한 시트에 구역 열이 있어요
            </label>
            <label className="admin-check">
              <input type="radio" name="import-mode" checked={mode === 'tabs'} onChange={() => setMode('tabs')} />탭마다 구역이에요
            </label>
          </fieldset>
          {mode === 'column' && sheet && (
            <>
              {sheets.length > 1 && (
                <div className="field">
                  <label htmlFor="import-sheet">시트</label>
                  <select id="import-sheet" value={sheetName} onChange={(e) => selectSheet(sheets, e.target.value)}>
                    {sheets.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <ColumnSettings
                sheet={sheet}
                cells={cells}
                mapping={mapping}
                setMapping={setMapping}
                hasHeader={hasHeader}
                setHasHeader={setHasHeader}
                fallback={fallback}
                setFallback={setFallback}
              />
              {mapping.name === NONE && <p className="muted">이름 열을 고르면 미리보기가 나와요.</p>}
            </>
          )}
          {mode === 'tabs' && <TabSettings sheets={sheets} cells={cells} links={links} setLinks={setLinks} />}
          {mode === 'tabs' && raw.length === 0 && <p className="muted">구역에 연결한 시트가 있으면 미리보기가 나와요.</p>}
          {raw.length > 0 && <ImportPreview raw={raw} cells={cells} existing={existing} onImported={() => setVersion((v) => v + 1)} />}
        </>
      )}
    </>
  )
}

/** /admin/import?unit=<id> — 엑셀·CSV 명단 가져오기. */
export function ImportPage() {
  return <AdminPage title="명단 가져오기">{(ctx) => <ImportBody ctx={ctx} />}</AdminPage>
}
