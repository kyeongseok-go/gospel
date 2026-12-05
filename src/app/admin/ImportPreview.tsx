import { useMemo, useState } from 'react'
import { Message } from './AdminPage'
import { errorText, importPeople } from './api'
import { canInclude, classifyRows, defaultIncluded, STATUS_TEXT, summarize, toPayload } from './importParse'
import type { CellOption, ExistingName, ImportStatus, RawImportRow } from './types'

const BADGE_CLASS: Readonly<Record<ImportStatus, string>> = {
  new: 'badge badge-ok',
  homonym: 'badge',
  exists: 'badge badge-warn',
  dupInFile: 'badge badge-warn',
  noCell: 'badge badge-warn',
  noName: 'badge badge-warn',
  tooLong: 'badge badge-warn',
}

interface Props {
  raw: readonly RawImportRow[]
  cells: readonly CellOption[]
  existing: readonly ExistingName[]
  /** 가져오기가 끝나면 부른다(이미 있음 표시를 새로 하려고 현재 명단을 다시 읽는다) */
  onImported: () => void
}

/** 미리보기 표와 [가져오기 확정]. 행마다 포함 여부를 체크박스로 바꾼다. */
export function ImportPreview({ raw, cells, existing, onImported }: Props) {
  const rows = useMemo(() => classifyRows(raw, cells, existing), [raw, cells, existing])
  const [prevRows, setPrevRows] = useState(rows)
  const [overrides, setOverrides] = useState<ReadonlyMap<number, boolean>>(new Map())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  if (rows !== prevRows) {
    setPrevRows(rows)
    setOverrides(new Map())
  }

  const isIncluded = (key: number, status: ImportStatus): boolean => overrides.get(key) ?? defaultIncluded(status)
  const included = new Set(rows.filter((r) => isIncluded(r.key, r.status)).map((r) => r.key))
  const payload = toPayload(rows, included)
  const counts = summarize(rows)

  function toggle(key: number, value: boolean) {
    setOverrides((prev) => new Map([...prev, [key, value]]))
  }

  async function confirm() {
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      const done = await importPeople(payload)
      setResult(`${done.toLocaleString('ko-KR')}명을 가져왔어요.`)
      onImported()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="preview-h">
      <h2 id="preview-h" className="admin-section">
        미리보기
      </h2>
      <p className="muted" role="status">
        총 {rows.length.toLocaleString('ko-KR')}행:{' '}
        {(Object.keys(STATUS_TEXT) as ImportStatus[])
          .filter((s) => counts[s] > 0)
          .map((s) => `${STATUS_TEXT[s]} ${counts[s]}`)
          .join(' · ') || '없음'}
      </p>
      <p className="muted">‘이미 있음’과 ‘파일 안 중복’은 처음에 빠져 있어요. 필요하면 체크해서 넣을 수 있어요.</p>
      {rows.length > 0 && (
        <div className="table-wrap">
          <table className="data admin-preview admin-wide">
            <caption className="muted">가져오기 미리보기</caption>
            <thead>
              <tr>
                <th scope="col">포함</th>
                <th scope="col">구역</th>
                <th scope="col">이름</th>
                <th scope="col">구분</th>
                <th scope="col">전화 뒷4</th>
                <th scope="col">상태</th>
                <th scope="col">위치</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`${r.name || '이름 없음'} (${r.source}) 포함`}
                      checked={included.has(r.key)}
                      disabled={!canInclude(r.status)}
                      onChange={(e) => toggle(r.key, e.target.checked)}
                    />
                  </td>
                  <td>{r.cellName}</td>
                  <td>{r.name}</td>
                  <td>{r.category}</td>
                  <td>{r.phoneLast4}</td>
                  <td>
                    <span className={BADGE_CLASS[r.status]}>{STATUS_TEXT[r.status]}</span>
                  </td>
                  <td className="muted">{r.source}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="admin-actions" style={{ marginTop: 'var(--space-3)' }}>
        <button type="button" className="btn btn-primary" disabled={busy || payload.length === 0} onClick={() => void confirm()}>
          가져오기 확정
        </button>
        <span className="muted">{payload.length.toLocaleString('ko-KR')}명을 넣어요</span>
      </div>
      <Message error={error} ok={result} />
    </section>
  )
}
