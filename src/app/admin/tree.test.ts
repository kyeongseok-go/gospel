import { describe, expect, it } from 'vitest'
import { buildTree, defaultChildKind, descendantIds, flattenTree, moveTargets, subtreeUnits } from './tree'
import type { OrgUnit } from './types'

const u = (id: string, parentId: string | null, kind: OrgUnit['kind'], name: string, sort = 0, archived = false): OrgUnit => ({
  id, parentId, kind, name, sort, archived,
})

const UNITS: OrgUnit[] = [
  u('m', null, 'mission', '가상선교'),
  u('d2', 'm', 'district', '나교구', 2),
  u('d1', 'm', 'district', '다교구', 1),
  u('c1', 'd1', 'cell', '1구역'),
  u('c2', 'd1', 'cell', '2구역', 0, true),
  u('r1', 'd2', 'region', '동지역'),
  u('c3', 'r1', 'cell', '1구역'),
  u('other', null, 'mission', '다른선교'),
]

describe('buildTree', () => {
  it('builds nested nodes under the root with depth', () => {
    const tree = buildTree(UNITS, 'm')
    expect(tree.unit.id).toBe('m')
    expect(tree.depth).toBe(0)
    expect(tree.children.map((c) => c.unit.id)).toEqual(['d1', 'd2'])
    expect(tree.children[1].children[0].children[0].depth).toBe(3)
  })

  it('sorts siblings by sort then name', () => {
    const flat = [u('p', null, 'mission', 'P'), u('b', 'p', 'district', '나'), u('a', 'p', 'district', '가')]
    expect(buildTree(flat, 'p').children.map((c) => c.unit.id)).toEqual(['a', 'b'])
  })

  it('does not mutate the input list', () => {
    const copy = JSON.stringify(UNITS)
    buildTree(UNITS, 'm')
    expect(JSON.stringify(UNITS)).toBe(copy)
  })

  it('returns a lone node for an unknown root id', () => {
    const tree = buildTree(UNITS, 'nope')
    expect(tree.children).toEqual([])
    expect(tree.unit.id).toBe('nope')
  })

  it('survives a parent cycle without looping forever', () => {
    const cyc = [u('a', 'b', 'district', 'A'), u('b', 'a', 'district', 'B')]
    expect(buildTree(cyc, 'a').children.length).toBeLessThanOrEqual(1)
  })
})

describe('flattenTree', () => {
  it('lists nodes depth-first in display order', () => {
    expect(flattenTree(buildTree(UNITS, 'm')).map((n) => n.unit.id)).toEqual(['m', 'd1', 'c1', 'c2', 'd2', 'r1', 'c3'])
  })
})

describe('descendantIds / subtreeUnits', () => {
  it('collects every id below a unit, not itself', () => {
    expect([...descendantIds(UNITS, 'd2')].sort()).toEqual(['c3', 'r1'])
  })
  it('subtreeUnits includes the root and excludes other trees', () => {
    expect(subtreeUnits(UNITS, 'd1').map((x) => x.id).sort()).toEqual(['c1', 'c2', 'd1'])
  })
})

describe('moveTargets', () => {
  it('excludes the unit itself and its descendants, and stays inside the root', () => {
    const ids = moveTargets(UNITS, 'm', 'd2').map((x) => x.id)
    expect(ids).toContain('m')
    expect(ids).toContain('d1')
    expect(ids).not.toContain('d2')
    expect(ids).not.toContain('r1')
    expect(ids).not.toContain('other')
  })
  it('hides archived units from move targets', () => {
    expect(moveTargets(UNITS, 'm', 'd2').map((x) => x.id)).not.toContain('c2')
  })
  it('hides cells as parents (a cell has no children)', () => {
    expect(moveTargets(UNITS, 'm', 'd2').map((x) => x.id)).not.toContain('c1')
  })
})

describe('defaultChildKind', () => {
  it('suggests the next level down', () => {
    expect(defaultChildKind('mission')).toBe('district')
    expect(defaultChildKind('district')).toBe('cell')
    expect(defaultChildKind('region')).toBe('cell')
    expect(defaultChildKind('bureau')).toBe('district')
    expect(defaultChildKind('cell')).toBe('cell')
  })
})
