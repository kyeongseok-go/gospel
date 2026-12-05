import { useCallback, useEffect, useState } from 'react'
import { AdminPage, Message, type AdminContext } from './AdminPage'
import { errorText, exportPeople, searchPeople } from './api'
import { saveBlob } from './download'
import { exportFileName, exportToAoa, exportToCsv } from './exportCsv'
import { pageInfo } from './paging'
import { PersonRowView } from './PersonRowView'
import { subtreeUnits } from './tree'
import type { PersonRow } from './types'
import { fetchCategories } from './api'

function categoryNames(ctx: AdminContext, all: { unitId: string; name: string; sort: number }[]): string[] {
  const parents = new Map(ctx.units.map((u) => [u.id, u.parentId]))
  const relevant = new Set(subtreeUnits(ctx.units, ctx.unitId).map((u) => u.id))
  for (let cur = parents.get(ctx.unitId) ?? null, i = 0; cur && i < 32; cur = parents.get(cur) ?? null, i++) relevant.add(cur)
  const names = all.filter((c) => relevant.has(c.unitId)).sort((a, b) => a.sort - b.sort).map((c) => c.name)
  return [...new Set(names)]
}

function PeopleBody({ ctx }: { ctx: AdminContext }) {
  const [draft, setDraft] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [data, setData] = useState<{ rows: PersonRow[]; total: number } | null>(null)
  const [categories, setCategories] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const [busy, setBusy] = useState(false)

  const cells = subtreeUnits(ctx.units, ctx.unitId).filter((u) => u.kind === 'cell' && !u.archived)
  const parentName = (id: string | null) => ctx.units.find((u) => u.id === id)?.name ?? ''

  useEffect(() => {
    let alive = true
    searchPeople(ctx.unitId, query, page)
      .then((d) => {
        if (!alive) return
        setData(d)
        setError(null)
      })
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [ctx.unitId, query, page, version])

  useEffect(() => {
    let alive = true
    fetchCategories()
      .then((rows) => alive && setCategories(categoryNames(ctx, rows)))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [ctx])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  function search(e: React.FormEvent) {
    e.preventDefault()
    setPage(0)
    setQuery(draft.trim())
  }

  async function download(kind: 'xlsx' | 'csv') {
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      const rows = await exportPeople(ctx.unitId)
      const name = exportFileName(ctx.unit.name, new Date(), kind)
      if (kind === 'csv') {
        saveBlob(new Blob([exportToCsv(rows)], { type: 'text/csv;charset=utf-8' }), name)
      } else {
        const XLSX = await import('xlsx')
        const book = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(exportToAoa(rows)), '명단')
        const bytes = XLSX.write(book, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer
        saveBlob(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name)
      }
      setOk(`${rows.length}명을 ${name} 으로 저장했어요.`)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const info = pageInfo(data?.total ?? 0, page)
  return (
    <>
      <form className="admin-row-form" role="search" onSubmit={search}>
        <div className="field">
          <label htmlFor="people-q">이름 검색</label>
          <input id="people-q" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary">
          검색
        </button>
        {ctx.canManage && (
          <div className="admin-actions">
            <button type="button" className="btn" disabled={busy} onClick={() => void download('xlsx')}>
              내보내기 (엑셀)
            </button>
            <button type="button" className="btn" disabled={busy} onClick={() => void download('csv')}>
              내보내기 (CSV)
            </button>
          </div>
        )}
      </form>
      <Message error={error} ok={ok} />
      {data && (
        <p className="muted" role="status">
          전체 {data.total.toLocaleString('ko-KR')}명 · {info.from}–{info.to}번째 ({page + 1}/{info.pages}쪽)
        </p>
      )}
      {data && data.rows.length === 0 && <p className="muted">조건에 맞는 사람이 없어요.</p>}
      {data && data.rows.length > 0 && (
        <div className="table-wrap">
          <table className="data admin-wide">
            <caption className="muted">명단</caption>
            <thead>
              <tr>
                <th scope="col">이름</th>
                <th scope="col">구분</th>
                <th scope="col">상태</th>
                <th scope="col">구역</th>
                <th scope="col">{ctx.canManage ? '저장·정리' : ''}</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <PersonRowView
                  key={`${row.personId}-${row.unitId}-${row.status}-${row.category ?? ''}`}
                  row={row}
                  cells={cells}
                  parentName={parentName}
                  categories={categories}
                  canManage={ctx.canManage}
                  onChanged={(message) => {
                    setOk(message)
                    reload()
                  }}
                  onError={setError}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="admin-pager">
        <button type="button" className="btn" disabled={!info.hasPrev} onClick={() => setPage((p) => Math.max(0, p - 1))}>
          이전
        </button>
        <button type="button" className="btn" disabled={!info.hasNext} onClick={() => setPage((p) => p + 1)}>
          다음
        </button>
      </div>
    </>
  )
}

/** /admin/people?unit=<id> — 명단 검색·이동·상태·익명화·내보내기. */
export function PeoplePage() {
  return <AdminPage title="명단" need="roster.read">{(ctx) => <PeopleBody ctx={ctx} />}</AdminPage>
}
