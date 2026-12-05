import { describe, expect, it } from 'vitest'
import { can, ROLE_ACTIONS, type Actor, type Role } from './can'

const tree = new Map<string, string | null>([
  ['bureau', null],
  ['gospel', 'bureau'],
  ['talent', 'gospel'],
  ['cell1', 'talent'],
  ['cell2', 'talent'],
  ['hope', 'gospel'],
])
const parentOf = (id: string) => tree.get(id) ?? null

const actor = (role: Role, unitId: string): Actor => ({ roles: [{ role, unitId }] })

describe('can', () => {
  it('allows leader to write attendance in own cell', () => {
    expect(can(actor('leader', 'cell1'), 'attendance.write', 'cell1', parentOf)).toBe(true)
  })
  it('denies leader in another cell', () => {
    expect(can(actor('leader', 'cell1'), 'attendance.write', 'cell2', parentOf)).toBe(false)
  })
  it('lets higher roles cover descendants', () => {
    expect(can(actor('clerk', 'talent'), 'attendance.submit', 'cell2', parentOf)).toBe(true)
    expect(can(actor('clerk', 'talent'), 'attendance.submit', 'hope', parentOf)).toBe(false)
  })
  it('admin may do anything below its unit', () => {
    expect(can(actor('admin', 'gospel'), 'staff.manage', 'cell1', parentOf)).toBe(true)
    expect(can(actor('admin', 'gospel'), 'staff.manage', 'bureau', parentOf)).toBe(false)
  })
  it('pastor reads but never writes', () => {
    expect(can(actor('pastor', 'gospel'), 'report.read', 'talent', parentOf)).toBe(true)
    expect(can(actor('pastor', 'gospel'), 'attendance.write', 'cell1', parentOf)).toBe(false)
  })
  it('anonymous actor can do nothing', () => {
    expect(can(null, 'roster.read', 'cell1', parentOf)).toBe(false)
  })
  it('stops on cyclic parents', () => {
    const loop = (id: string) => (id === 'a' ? 'b' : 'a')
    expect(can(actor('leader', 'z'), 'roster.read', 'a', loop)).toBe(false)
  })
  it('keeps the same table as the database function', () => {
    expect(ROLE_ACTIONS.mission_clerk).toEqual(['count.write', 'report.read'])
    expect(ROLE_ACTIONS.leader).toContain('attendance.submit')
  })
})
