import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { can, type Action } from '../../core/can'
import { toActor, useSession } from '../../core/session'
import { AdminGate } from '../../modules/forms/AdminGate'
import { useUnits } from './useUnits'
import './admin.css'
import type { OrgUnit } from './types'

export interface AdminContext {
  unitId: string
  unit: OrgUnit
  units: OrgUnit[]
  /** 이 단위에서 조직·사람·링크를 고칠 수 있는가(staff.manage) */
  canManage: boolean
  /** 조직 목록을 다시 불러온다(조직을 고친 뒤) */
  reloadUnits: () => void
}

interface AdminPageProps {
  title: string
  /** 화면을 보는 데 필요한 권한. 기본은 staff.manage */
  need?: Action
  children: (ctx: AdminContext) => ReactNode
}

function Notice({ role, children }: { role: 'alert' | 'status'; children: ReactNode }) {
  return (
    <main className="page admin-page">
      <p role={role} className={role === 'alert' ? 'error' : 'muted'}>
        {children}
      </p>
    </main>
  )
}

function AdminPageBody({ title, need = 'staff.manage', children }: AdminPageProps) {
  const [params] = useSearchParams()
  const unitId = params.get('unit')
  const me = useSession((s) => s.me)
  const { units, error, reload } = useUnits()

  if (!unitId) return <Notice role="alert">어느 조직의 관리 화면인지 알 수 없어요. 관리자 홈에서 다시 들어와 주세요.</Notice>
  if (error) return <Notice role="alert">{error}</Notice>
  if (!units) return <Notice role="status">불러오는 중…</Notice>
  const unit = units.find((u) => u.id === unitId)
  if (!unit) return <Notice role="alert">찾을 수 없는 조직이에요. 관리자 홈에서 다시 들어와 주세요.</Notice>

  const parents = new Map(units.map((u) => [u.id, u.parentId]))
  const parentOf = (id: string): string | null => parents.get(id) ?? null
  const allowed = can(toActor(me), need, unitId, parentOf)
  if (!allowed) return <Notice role="alert">이 화면을 볼 권한이 없어요. 관리자에게 권한을 요청해 주세요.</Notice>

  const canManage = can(toActor(me), 'staff.manage', unitId, parentOf)
  return (
    <main className="page admin-page">
      <div className="page-head">
        <h1>{title}</h1>
        <Link to={`/admin/core?unit=${unitId}`}>코어 관리</Link>
      </div>
      <p className="muted admin-unit">{unit.name}</p>
      {children({ unitId, unit, units, canManage, reloadUnits: reload })}
    </main>
  )
}

/** 코어 관리 화면 공통 껍데기: 직원 확인 → ?unit= 확인 → 조직 목록 → 권한 확인 → 본문. */
export function AdminPage(props: AdminPageProps) {
  return (
    <AdminGate>
      <AdminPageBody {...props} />
    </AdminGate>
  )
}

/** 메시지 한 줄(오류는 role="alert", 안내는 role="status"). 비어 있으면 아무것도 그리지 않는다. */
export function Message({ error, ok }: { error?: string | null; ok?: string | null }) {
  return (
    <>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {ok && (
        <p role="status" className="admin-ok">
          {ok}
        </p>
      )}
    </>
  )
}
