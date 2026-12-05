import { useCallback, useEffect, useState } from 'react'
import type { Role } from '../../core/can'
import { AdminPage, Message, type AdminContext } from './AdminPage'
import { errorText, grantRole, issueInvite, listStaff, resetPin, revokeInvite } from './api'
import { inviteLink, roleLabel, ROLES } from './roles'
import { SecretCard } from './SecretCard'
import { buildTree, flattenTree } from './tree'
import type { StaffRow } from './types'

interface Secret {
  title: string
  link?: string
  pin: string
}

function UnitSelect({ id, ctx, value, onChange }: { id: string; ctx: AdminContext; value: string; onChange: (v: string) => void }) {
  const nodes = flattenTree(buildTree(ctx.units, ctx.unitId)).filter((n) => !n.unit.archived)
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {nodes.map((n) => (
        <option key={n.unit.id} value={n.unit.id}>
          {'　'.repeat(n.depth)}
          {n.unit.name}
        </option>
      ))}
    </select>
  )
}

function IssueForm({ ctx, onSecret, onError }: { ctx: AdminContext; onSecret: (s: Secret) => void; onError: (m: string | null) => void }) {
  const [label, setLabel] = useState('')
  const [unit, setUnit] = useState(ctx.unitId)
  const [role, setRole] = useState<Role>('leader')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (label.trim() === '') {
      onError('이름표를 적어 주세요. 예: 소망 1구역장')
      return
    }
    setBusy(true)
    onError(null)
    try {
      const invite = await issueInvite(label.trim(), unit, role)
      onSecret({
        title: `‘${label.trim()}’ 새 링크`,
        link: inviteLink(location.origin, location.pathname, invite.token),
        pin: invite.pin,
      })
      setLabel('')
    } catch (err) {
      onError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="admin-row-form" onSubmit={(e) => void submit(e)} aria-label="새 링크 발급">
      <div className="field">
        <label htmlFor="inv-label">이름표</label>
        <input id="inv-label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="예: 소망 1구역장" required />
      </div>
      <div className="field">
        <label htmlFor="inv-unit">단위</label>
        <UnitSelect id="inv-unit" ctx={ctx} value={unit} onChange={setUnit} />
      </div>
      <div className="field">
        <label htmlFor="inv-role">역할</label>
        <select id="inv-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {roleLabel(r)}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn btn-primary" disabled={busy}>
        새 링크 만들기
      </button>
    </form>
  )
}

function RoleForm({ ctx, row, onDone, onError }: { ctx: AdminContext; row: StaffRow; onDone: (m: string) => void; onError: (m: string) => void }) {
  const [unit, setUnit] = useState(ctx.unitId)
  const [role, setRole] = useState<Role>('leader')
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      await grantRole(row.staffId, unit, role)
      onDone(`${row.label} 에게 역할을 추가했어요.`)
    } catch (err) {
      onError(errorText(err))
    }
  }
  return (
    <form className="admin-editor admin-row-form" onSubmit={(e) => void submit(e)} aria-label={`${row.label} 역할 추가`}>
      <div className="field">
        <label htmlFor={`role-unit-${row.staffId}`}>단위</label>
        <UnitSelect id={`role-unit-${row.staffId}`} ctx={ctx} value={unit} onChange={setUnit} />
      </div>
      <div className="field">
        <label htmlFor={`role-role-${row.staffId}`}>역할</label>
        <select id={`role-role-${row.staffId}`} value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {roleLabel(r)}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" className="btn btn-primary btn-sm">
        역할 추가
      </button>
    </form>
  )
}

function StaffBody({ ctx }: { ctx: AdminContext }) {
  const [rows, setRows] = useState<StaffRow[] | null>(null)
  const [secret, setSecret] = useState<Secret | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [roleFor, setRoleFor] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let alive = true
    listStaff(ctx.unitId)
      .then((r) => alive && setRows(r))
      .catch((e) => alive && setError(errorText(e)))
    return () => {
      alive = false
    }
  }, [ctx.unitId, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  async function revoke(row: StaffRow) {
    if (!window.confirm(`‘${row.label}’ 링크를 끊을까요? 그 링크를 가진 기기는 바로 못 들어와요. 다시 쓰려면 새 링크를 만들어야 해요.`)) return
    setError(null)
    setOk(null)
    try {
      await revokeInvite(row.staffId)
      setOk(`‘${row.label}’ 링크를 끊었어요.`)
      reload()
    } catch (e) {
      setError(errorText(e))
    }
  }

  async function reissuePin(row: StaffRow) {
    setError(null)
    setOk(null)
    try {
      const pin = await resetPin(row.staffId)
      setSecret({ title: `‘${row.label}’ 새 PIN`, pin })
      reload()
    } catch (e) {
      setError(errorText(e))
    }
  }

  return (
    <>
      <p className="muted">재발급은 ‘링크 끊기’ 뒤에 새 링크를 만드는 거예요. PIN 만 잊었거나 잠겼다면 ‘PIN 재발급·잠금 해제’를 쓰세요.</p>
      {ctx.canManage && <IssueForm ctx={ctx} onSecret={(s) => { setOk(null); setSecret(s); reload() }} onError={setError} />}
      {secret && <SecretCard title={secret.title} link={secret.link} pin={secret.pin} onClose={() => setSecret(null)} />}
      <Message error={error} ok={ok} />
      <h2 className="admin-section">링크 목록</h2>
      {rows && rows.length === 0 && <p className="muted">아직 만든 링크가 없어요.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="data admin-wide">
            <caption className="muted">리더 링크 목록</caption>
            <thead>
              <tr>
                <th scope="col">이름표</th>
                <th scope="col">역할</th>
                <th scope="col">단위</th>
                <th scope="col">잠김</th>
                <th scope="col">끊김</th>
                <th scope="col" className="num">기기</th>
                <th scope="col">관리</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <StaffTableRow key={`${r.staffId}-${r.unitId}-${r.role}`} row={r} ctx={ctx} roleOpen={roleFor === r.staffId} onToggleRole={() => setRoleFor(roleFor === r.staffId ? null : r.staffId)} onRevoke={() => void revoke(r)} onReset={() => void reissuePin(r)} onRoleDone={(m) => { setOk(m); setRoleFor(null); reload() }} onError={setError} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function StaffTableRow({ row, ctx, roleOpen, onToggleRole, onRevoke, onReset, onRoleDone, onError }: {
  row: StaffRow
  ctx: AdminContext
  roleOpen: boolean
  onToggleRole: () => void
  onRevoke: () => void
  onReset: () => void
  onRoleDone: (m: string) => void
  onError: (m: string) => void
}) {
  return (
    <>
      <tr>
        <th scope="row">{row.label}</th>
        <td>{roleLabel(row.role)}</td>
        <td>{row.unitName}</td>
        <td>{row.locked ? <span className="badge badge-warn">잠김</span> : '–'}</td>
        <td>{row.revoked ? <span className="badge badge-warn">끊김</span> : '–'}</td>
        <td className="num">{row.devices}</td>
        <td>
          {ctx.canManage && !row.revoked && (
            <div className="admin-actions">
              <button type="button" className="btn btn-sm" aria-label={`${row.label} PIN 재발급·잠금 해제`} onClick={onReset}>
                PIN 재발급·잠금 해제
              </button>
              <button type="button" className="btn btn-sm" aria-label={`${row.label} 역할 추가`} aria-expanded={roleOpen} onClick={onToggleRole}>
                역할 추가
              </button>
              <button type="button" className="btn btn-sm btn-danger" aria-label={`${row.label} 끊기`} onClick={onRevoke}>
                끊기
              </button>
            </div>
          )}
        </td>
      </tr>
      {roleOpen && (
        <tr>
          <td colSpan={7}>
            <RoleForm ctx={ctx} row={row} onDone={onRoleDone} onError={onError} />
          </td>
        </tr>
      )}
    </>
  )
}

/** /admin/staff?unit=<id> — 리더 링크 발급·끊기·PIN 재발급·역할 추가. */
export function StaffPage() {
  return <AdminPage title="리더 링크">{(ctx) => <StaffBody ctx={ctx} />}</AdminPage>
}
