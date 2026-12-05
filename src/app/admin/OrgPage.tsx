import { useState } from 'react'
import { AdminPage, Message, type AdminContext } from './AdminPage'
import { errorText, saveUnit } from './api'
import { CategoriesPanel } from './CategoriesPanel'
import { TermsPanel } from './TermsPanel'
import { buildTree, defaultChildKind, flattenTree, moveTargets } from './tree'
import type { OrgUnit, TreeNode, UnitKind } from './types'

const KIND_LABEL: Readonly<Record<UnitKind, string>> = {
  bureau: '본부', mission: '선교회', district: '교구', region: '지역', cell: '구역',
}
const ADD_KINDS: readonly UnitKind[] = ['district', 'region', 'cell']

type Editing = { mode: 'add'; parent: OrgUnit } | { mode: 'edit'; unit: OrgUnit }

interface EditorProps {
  editing: Editing
  ctx: AdminContext
  onDone: (message: string) => void
  onCancel: () => void
}

function UnitEditor({ editing, ctx, onDone, onCancel }: EditorProps) {
  const isAdd = editing.mode === 'add'
  const base = editing.mode === 'edit' ? editing.unit : null
  const [name, setName] = useState(base?.name ?? '')
  const [kind, setKind] = useState<UnitKind>(base?.kind ?? defaultChildKind(isAdd ? editing.parent.kind : 'district'))
  const [parentId, setParentId] = useState(base?.parentId ?? (isAdd ? editing.parent.id : ctx.unitId))
  const [sort, setSort] = useState(String(base?.sort ?? 0))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const parents = base ? moveTargets(ctx.units, ctx.unitId, base.id) : []
  const label = isAdd ? `${editing.parent.name} 아래 추가` : `${base?.name} 고치기`

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed === '' || trimmed.length > 40) {
      setError('이름은 1~40자로 적어 주세요.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await saveUnit({ id: base?.id, parentId, kind, name: trimmed, sort: Number(sort) || 0, archived: base?.archived ?? false })
      onDone(isAdd ? `'${trimmed}' 을(를) 추가했어요.` : `'${trimmed}' 을(를) 저장했어요.`)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <form className="admin-editor admin-row-form" onSubmit={(e) => void submit(e)} aria-label={label}>
      <div className="field">
        <label htmlFor="unit-name">이름</label>
        <input id="unit-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} required />
      </div>
      {isAdd && (
        <div className="field">
          <label htmlFor="unit-kind">종류</label>
          <select id="unit-kind" value={kind} onChange={(e) => setKind(e.target.value as UnitKind)}>
            {ADD_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </div>
      )}
      {!isAdd && (
        <div className="field">
          <label htmlFor="unit-parent">상위 단위</label>
          <select id="unit-parent" value={parentId} onChange={(e) => setParentId(e.target.value)}>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({KIND_LABEL[p.kind]})
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="field">
        <label htmlFor="unit-sort">순서</label>
        <input id="unit-sort" type="number" inputMode="numeric" value={sort} onChange={(e) => setSort(e.target.value)} />
      </div>
      <div className="admin-actions">
        <button type="submit" className="btn btn-primary" disabled={busy}>
          저장
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          취소
        </button>
      </div>
      <Message error={error} />
    </form>
  )
}

function TreeRow({ node, editing, ctx, onEdit, onToggleArchive, onDone }: {
  node: TreeNode
  editing: Editing | null
  ctx: AdminContext
  onEdit: (e: Editing | null) => void
  onToggleArchive: (u: OrgUnit) => void
  onDone: (message: string) => void
}) {
  const { unit } = node
  const isRoot = unit.id === ctx.unitId
  const isEditingHere = editing && (editing.mode === 'add' ? editing.parent.id === unit.id : editing.unit.id === unit.id)
  return (
    <li style={{ '--depth': node.depth } as React.CSSProperties} className={unit.archived ? 'archived' : undefined}>
      <div className="row">
        <span className="name">{unit.name}</span>
        <span className="badge">{KIND_LABEL[unit.kind]}</span>
        {unit.archived && <span className="badge badge-warn">보관됨</span>}
        {ctx.canManage && unit.kind !== 'cell' && (
          <button type="button" className="btn btn-sm" aria-label={`${unit.name} 하위 추가`} onClick={() => onEdit({ mode: 'add', parent: unit })}>
            하위 추가
          </button>
        )}
        {ctx.canManage && !isRoot && (
          <>
            <button type="button" className="btn btn-sm" aria-label={`${unit.name} 고치기`} onClick={() => onEdit({ mode: 'edit', unit })}>
              이름·위치
            </button>
            <button type="button" className="btn btn-sm" aria-label={`${unit.name} ${unit.archived ? '보관 해제' : '보관'}`} onClick={() => onToggleArchive(unit)}>
              {unit.archived ? '보관 해제' : '보관'}
            </button>
          </>
        )}
      </div>
      {isEditingHere && editing && (
        <UnitEditor key={`${editing.mode}-${unit.id}`} editing={editing} ctx={ctx} onDone={onDone} onCancel={() => onEdit(null)} />
      )}
    </li>
  )
}

function OrgBody({ ctx }: { ctx: AdminContext }) {
  const [editing, setEditing] = useState<Editing | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const nodes = flattenTree(buildTree(ctx.units, ctx.unitId))

  function done(message: string) {
    setEditing(null)
    setError(null)
    setOk(message)
    ctx.reloadUnits()
  }

  async function toggleArchive(unit: OrgUnit) {
    if (unit.parentId === null) return
    setOk(null)
    try {
      await saveUnit({ id: unit.id, parentId: unit.parentId, kind: unit.kind, name: unit.name, sort: unit.sort, archived: !unit.archived })
      done(unit.archived ? `'${unit.name}' 보관을 풀었어요.` : `'${unit.name}' 을(를) 보관했어요.`)
    } catch (e) {
      setError(errorText(e))
    }
  }

  return (
    <>
      <h2 className="admin-section">조직 트리</h2>
      <Message error={error} ok={ok} />
      <ul className="admin-tree" aria-label="조직 트리">
        {nodes.map((node) => (
          <TreeRow key={node.unit.id} node={node} editing={editing} ctx={ctx} onEdit={(e) => { setOk(null); setEditing(e) }} onToggleArchive={(u) => void toggleArchive(u)} onDone={done} />
        ))}
      </ul>
      <TermsPanel ctx={ctx} />
      <CategoriesPanel ctx={ctx} />
    </>
  )
}

/** /admin/org?unit=<id> — 조직 트리·임기·구분 목록. */
export function OrgPage() {
  return <AdminPage title="조직">{(ctx) => <OrgBody ctx={ctx} />}</AdminPage>
}
