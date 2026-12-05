import { useEffect, useState } from 'react'
import { Message, type AdminContext } from './AdminPage'
import { errorText, fetchCategories, setCategories } from './api'
import { parseCategoryText } from './categories'
import { subtreeUnits } from './tree'

/** 구분(직분 등) 목록 편집. 쉼표나 줄 단위로 적는다. */
export function CategoriesPanel({ ctx }: { ctx: AdminContext }) {
  const [target, setTarget] = useState(ctx.unitId)
  const [text, setText] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const choices = subtreeUnits(ctx.units, ctx.unitId).filter((u) => u.kind !== 'cell')

  useEffect(() => {
    let alive = true
    fetchCategories()
      .then((rows) => {
        if (!alive) return
        const names = rows.filter((r) => r.unitId === target).sort((a, b) => a.sort - b.sort).map((r) => r.name)
        setText(names.join('\n'))
        setLoaded(true)
      })
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [target])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    const parsed = parseCategoryText(text)
    if (parsed.tooLong.length > 0) {
      setError(`20자를 넘는 구분이 있어요: ${parsed.tooLong.join(', ')}`)
      return
    }
    setBusy(true)
    setError(null)
    setOk(null)
    try {
      await setCategories(target, parsed.names)
      setText(parsed.names.join('\n'))
      setOk(`구분 ${parsed.names.length}개를 저장했어요.`)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="cat-h">
      <h2 id="cat-h" className="admin-section">
        구분 목록
      </h2>
      <form onSubmit={(e) => void save(e)} aria-label="구분 목록 편집">
        <div className="field">
          <label htmlFor="cat-unit">단위</label>
          <select id="cat-unit" value={target} onChange={(e) => { setLoaded(false); setOk(null); setTarget(e.target.value) }}>
            {choices.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="cat-text">구분(쉼표 또는 줄마다 하나)</label>
          <textarea id="cat-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} disabled={!ctx.canManage || !loaded} />
        </div>
        {ctx.canManage && (
          <button type="submit" className="btn btn-primary" disabled={busy || !loaded}>
            구분 저장
          </button>
        )}
      </form>
      <Message error={error} ok={ok} />
    </section>
  )
}
