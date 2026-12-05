import { useEffect, useState } from 'react'
import { AdminPage, Message, type AdminContext } from './AdminPage'
import { errorText, listAudit } from './api'
import { actionLabel, payloadText } from './roles'
import type { AuditRow } from './types'

const PAGE = 50

function formatAt(iso: string): string {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function AuditBody({ ctx }: { ctx: AdminContext }) {
  const [rows, setRows] = useState<AuditRow[] | null>(null)
  const [more, setMore] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    listAudit(ctx.unitId, null)
      .then((r) => {
        if (!alive) return
        setRows(r)
        setMore(r.length === PAGE)
      })
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [ctx.unitId])

  async function loadMore() {
    if (!rows || rows.length === 0) return
    setBusy(true)
    setError(null)
    try {
      const next = await listAudit(ctx.unitId, rows[rows.length - 1].id)
      setRows([...rows, ...next])
      setMore(next.length === PAGE)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Message error={error} />
      {rows && rows.length === 0 && <p className="muted">아직 변경 기록이 없어요.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data admin-wide">
            <caption className="muted">변경 기록 (최근 순)</caption>
            <thead>
              <tr>
                <th scope="col">언제</th>
                <th scope="col">누가</th>
                <th scope="col">무엇을</th>
                <th scope="col">내용</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{formatAt(r.at)}</td>
                  <td>{r.staffLabel ?? '알 수 없음'}</td>
                  <td>{actionLabel(r.action)}</td>
                  <td className="admin-payload muted" title={payloadText(r.payload, 1000)}>
                    {payloadText(r.payload)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {more && (
        <div className="admin-pager">
          <button type="button" className="btn" disabled={busy} onClick={() => void loadMore()}>
            더 보기
          </button>
        </div>
      )}
    </>
  )
}

/** /admin/audit?unit=<id> — 변경 기록. */
export function AuditPage() {
  return <AdminPage title="변경 기록">{(ctx) => <AuditBody ctx={ctx} />}</AdminPage>
}
