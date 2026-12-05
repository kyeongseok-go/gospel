import { useEffect, useState } from 'react'
import { Message, type AdminContext } from './AdminPage'
import { errorText, fetchTerms, saveTerm } from './api'
import { subtreeUnits } from './tree'
import type { TermRow } from './types'

/** 임기 목록과 추가. 임기는 조직 단위마다 따로 둔다. */
export function TermsPanel({ ctx }: { ctx: AdminContext }) {
  const [terms, setTerms] = useState<TermRow[] | null>(null)
  const [version, setVersion] = useState(0)
  const [target, setTarget] = useState(ctx.unitId)
  const [name, setName] = useState('')
  const [startsOn, setStartsOn] = useState('')
  const [endsOn, setEndsOn] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const choices = subtreeUnits(ctx.units, ctx.unitId).filter((u) => u.kind !== 'cell')
  const nameOf = (id: string) => ctx.units.find((u) => u.id === id)?.name ?? ''

  useEffect(() => {
    let alive = true
    fetchTerms()
      .then((rows) => alive && setTerms(rows))
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [version])

  const inScope = new Set(subtreeUnits(ctx.units, ctx.unitId).map((u) => u.id))
  const visible = (terms ?? []).filter((t) => inScope.has(t.unitId))

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (endsOn !== '' && endsOn < startsOn) {
      setError('끝나는 날이 시작하는 날보다 빠를 수 없어요.')
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      await saveTerm({ orgUnitId: target, name: name.trim(), startsOn, endsOn })
      setName('')
      setStartsOn('')
      setEndsOn('')
      setOk('임기를 추가했어요.')
      setVersion((v) => v + 1)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="terms-h">
      <h2 id="terms-h" className="admin-section">
        임기
      </h2>
      {terms && visible.length === 0 && <p className="muted">등록된 임기가 없어요.</p>}
      {visible.length > 0 && (
        <div className="table-wrap">
          <table className="data">
            <caption className="muted">임기 목록</caption>
            <thead>
              <tr>
                <th scope="col">이름</th>
                <th scope="col">단위</th>
                <th scope="col">시작</th>
                <th scope="col">끝</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td>{nameOf(t.unitId)}</td>
                  <td>{t.startsOn}</td>
                  <td>{t.endsOn ?? '진행 중'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {ctx.canManage && (
        <form className="admin-row-form" onSubmit={(e) => void add(e)} aria-label="임기 추가">
          <div className="field">
            <label htmlFor="term-unit">단위</label>
            <select id="term-unit" value={target} onChange={(e) => setTarget(e.target.value)}>
              {choices.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="term-name">임기 이름</label>
            <input id="term-name" value={name} onChange={(e) => setName(e.target.value)} required placeholder="예: 2027년 임기" />
          </div>
          <div className="field">
            <label htmlFor="term-start">시작일</label>
            <input id="term-start" type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="term-end">끝나는 날(선택)</label>
            <input id="term-end" type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            임기 추가
          </button>
        </form>
      )}
      <Message error={error} ok={ok} />
    </section>
  )
}
