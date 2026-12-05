import { describe, expect, it } from 'vitest'
import { effectiveModule, moduleRows } from './modules'
import type { ModuleToggle, OrgUnit } from './types'

const u = (id: string, parentId: string | null): OrgUnit => ({ id, parentId, kind: 'district', name: id, sort: 0, archived: false })
const UNITS = [u('root', null), u('mid', 'root'), u('leaf', 'mid')]
const t = (unitId: string, module: string, enabled: boolean): ModuleToggle => ({ unitId, module, enabled })

describe('effectiveModule', () => {
  it('is on by default', () => {
    expect(effectiveModule(UNITS, [], 'leaf', 'forms')).toEqual({ enabled: true, inherited: true, sourceUnitId: null })
  })
  it('uses the unit own flag first', () => {
    expect(effectiveModule(UNITS, [t('leaf', 'forms', false), t('root', 'forms', true)], 'leaf', 'forms'))
      .toEqual({ enabled: false, inherited: false, sourceUnitId: 'leaf' })
  })
  it('falls back to the nearest ancestor', () => {
    expect(effectiveModule(UNITS, [t('root', 'forms', false), t('mid', 'forms', true)], 'leaf', 'forms'))
      .toEqual({ enabled: true, inherited: true, sourceUnitId: 'mid' })
  })
  it('ignores toggles of other modules', () => {
    expect(effectiveModule(UNITS, [t('leaf', 'attendance', false)], 'leaf', 'forms').enabled).toBe(true)
  })
})

describe('moduleRows', () => {
  it('lists active modules as switchable and the rest as not ready', () => {
    const rows = moduleRows(UNITS, [t('root', 'studio', false)], 'leaf', [
      { id: 'forms', title: '신청', status: 'active' },
      { id: 'studio', title: '이미지', status: 'active' },
      { id: 'games', title: '게임', status: 'placeholder' },
    ])
    expect(rows.map((r) => [r.id, r.ready, r.enabled])).toEqual([
      ['forms', true, true],
      ['studio', true, false],
      ['games', false, false],
    ])
  })
})
