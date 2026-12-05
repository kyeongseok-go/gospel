import type { ModuleToggle, OrgUnit } from './types'

export interface EffectiveModule {
  enabled: boolean
  /** 이 단위에 직접 켠/끈 기록이 없고 상위 설정(또는 기본값)을 따르는가 */
  inherited: boolean
  /** 값을 정한 단위(기본값이면 null) */
  sourceUnitId: string | null
}

const MAX_DEPTH = 32

/** DB 의 core_module_enabled 와 같은 규칙: 가장 가까운 조상(자기 포함)의 값을 따르고, 없으면 켜짐. */
export function effectiveModule(
  units: readonly OrgUnit[],
  toggles: readonly ModuleToggle[],
  unitId: string,
  module: string,
): EffectiveModule {
  const parentOf = new Map(units.map((u) => [u.id, u.parentId]))
  let current: string | null = unitId
  for (let depth = 0; current !== null && depth < MAX_DEPTH; depth++) {
    const here = current
    const hit = toggles.find((t) => t.unitId === here && t.module === module)
    if (hit) return { enabled: hit.enabled, inherited: here !== unitId, sourceUnitId: here }
    current = parentOf.get(current) ?? null
  }
  return { enabled: true, inherited: true, sourceUnitId: null }
}

export interface ModuleInfo {
  id: string
  title: string
  status: 'active' | 'placeholder'
}

export interface ModuleRow extends EffectiveModule {
  id: string
  title: string
  /** 켜고 끌 수 있는 모듈인가(자리만 둔 모듈은 false) */
  ready: boolean
}

export function moduleRows(
  units: readonly OrgUnit[],
  toggles: readonly ModuleToggle[],
  unitId: string,
  modules: readonly ModuleInfo[],
): ModuleRow[] {
  return modules.map((m) => {
    if (m.status !== 'active') {
      return { id: m.id, title: m.title, ready: false, enabled: false, inherited: true, sourceUnitId: null }
    }
    return { id: m.id, title: m.title, ready: true, ...effectiveModule(units, toggles, unitId, m.id) }
  })
}
