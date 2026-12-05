import { describe, expect, it } from 'vitest'
import { MODULES, activeModules } from './registry'

describe('module registry', () => {
  it('has unique ids and prefixes', () => {
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(MODULES.length)
    expect(new Set(MODULES.map((m) => m.tablePrefix)).size).toBe(MODULES.length)
  })
  it('activates only forms, attendance, studio', () => {
    expect(activeModules().map((m) => m.id)).toEqual(['forms', 'attendance', 'studio'])
  })
})
