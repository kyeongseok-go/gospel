import { useEffect, useState } from 'react'
import { MODULES } from '../../modules/registry'
import { AdminPage, Message, type AdminContext } from './AdminPage'
import { errorText, fetchToggles, setModule } from './api'
import { moduleRows } from './modules'
import { buildTree, flattenTree } from './tree'
import type { ModuleToggle } from './types'

function ModulesBody({ ctx }: { ctx: AdminContext }) {
  const [unit, setUnit] = useState(ctx.unitId)
  const [toggles, setToggles] = useState<ModuleToggle[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const nodes = flattenTree(buildTree(ctx.units, ctx.unitId)).filter((n) => n.unit.kind !== 'cell')

  useEffect(() => {
    let alive = true
    fetchToggles()
      .then((t) => alive && setToggles(t))
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [version])

  const rows = toggles ? moduleRows(ctx.units, toggles, unit, MODULES) : []
  const nameOf = (id: string | null) => ctx.units.find((u) => u.id === id)?.name ?? ''

  async function change(id: string, title: string, enabled: boolean) {
    setError(null)
    setOk(null)
    try {
      await setModule(unit, id, enabled)
      setOk(`${title} 을(를) ${enabled ? '켰어요' : '껐어요'}.`)
      setVersion((v) => v + 1)
    } catch (e) {
      setError(errorText(e))
    }
  }

  return (
    <>
      <p className="muted">끄면 그 조직과 아래 조직에서 해당 기능의 쓰기가 막혀요. 아래 조직에서 따로 켜면 거기만 다시 열려요.</p>
      <div className="field">
        <label htmlFor="mod-unit">조직</label>
        <select id="mod-unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
          {nodes.map((n) => (
            <option key={n.unit.id} value={n.unit.id}>
              {'　'.repeat(n.depth)}
              {n.unit.name}
            </option>
          ))}
        </select>
      </div>
      <Message error={error} ok={ok} />
      <ul className="admin-hub" aria-label="모듈 목록">
        {rows.map((m) => (
          <li key={m.id} className="card">
            {m.ready ? (
              <label className="admin-switch">
                <input type="checkbox" role="switch" checked={m.enabled} disabled={!ctx.canManage} onChange={(e) => void change(m.id, m.title, e.target.checked)} />
                <span>
                  <strong>{m.title}</strong>
                  {m.inherited && (
                    <span className="muted"> · {m.sourceUnitId ? `${nameOf(m.sourceUnitId)} 설정을 따름` : '기본값(켜짐)'}</span>
                  )}
                </span>
              </label>
            ) : (
              <p className="admin-switch">
                <strong>{m.title}</strong>
                <span className="badge">준비 안 됨</span>
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

/** /admin/modules?unit=<id> — 조직별 모듈 켜기·끄기. */
export function ModulesPage() {
  return <AdminPage title="모듈 켜기·끄기">{(ctx) => <ModulesBody ctx={ctx} />}</AdminPage>
}
