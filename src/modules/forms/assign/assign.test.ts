import { describe, expect, it } from 'vitest'
import { bundleLoads, bundlesFromRows, changedAssignments, parseBundleNames, splitEvenly } from './assign'
import type { Assignment, Bundle, GroupRow, Person } from './types'

const person = (id: string, districtRank: number, districtName = `교구${districtRank}`): Person => ({ id, name: id, districtName, districtRank })
const bundle = (id: string, capacity: number | null = null): Bundle => ({ id, name: id, capacity })
const freeze = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T

describe('parseBundleNames', () => {
  it('splits lines, trims, and drops blanks', () => {
    expect(parseBundleNames(' 1호차 \n\n2호차\r\n   \n3호차')).toEqual(['1호차', '2호차', '3호차'])
  })
})

describe('changedAssignments', () => {
  it('returns only differing entries and treats missing as null', () => {
    const before: Assignment = { a: 'g1', b: null }
    const after: Assignment = { a: 'g1', b: 'g2', c: null, d: 'g1' }
    expect(changedAssignments(before, after)).toEqual([
      { registrationId: 'b', groupId: 'g2' },
      { registrationId: 'd', groupId: 'g1' },
    ])
  })
  it('reports a release as groupId null', () => {
    expect(changedAssignments({ a: 'g1' }, { a: null })).toEqual([{ registrationId: 'a', groupId: null }])
  })
  it('returns nothing when equal', () => {
    expect(changedAssignments({ a: 'g1' }, { a: 'g1' })).toEqual([])
  })
})

describe('bundleLoads', () => {
  it('counts members, flags over-capacity, ignores unknown groups', () => {
    const loads = bundleLoads([bundle('g1', 2), bundle('g2', null), bundle('g3', 5)], { a: 'g1', b: 'g1', c: 'g1', d: 'g2', e: 'zzz', f: null })
    expect(loads.map((l) => [l.groupId, l.count, l.over])).toEqual([
      ['g1', 3, true],
      ['g2', 1, false],
      ['g3', 0, false],
    ])
  })
  it('is not over when exactly at capacity', () => {
    expect(bundleLoads([bundle('g1', 2)], { a: 'g1', b: 'g1' })[0].over).toBe(false)
  })
})

describe('bundlesFromRows', () => {
  const rows: GroupRow[] = [
    { group_id: 'g1', kind: '차량', name: '1호차', capacity: 40, sort: 1, registration_id: 'r1', person_name: '가', district_name: '소망' },
    { group_id: 'g1', kind: '차량', name: '1호차', capacity: 40, sort: 1, registration_id: 'r2', person_name: '나', district_name: '소망' },
    { group_id: 'g2', kind: '차량', name: '2호차', capacity: 40, sort: 2, registration_id: null, person_name: null, district_name: null },
    { group_id: 'g3', kind: '조', name: 'A조', capacity: null, sort: 1, registration_id: 'r1', person_name: '가', district_name: '소망' },
  ]
  it('builds bundles and assignment for one kind in sort order', () => {
    const result = bundlesFromRows(rows, '차량')
    expect(result.bundles).toEqual([
      { id: 'g1', name: '1호차', capacity: 40 },
      { id: 'g2', name: '2호차', capacity: 40 },
    ])
    expect(result.assignment).toEqual({ r1: 'g1', r2: 'g1' })
  })
  it('lists kinds in first-seen order', () => {
    expect(bundlesFromRows(rows, '조').bundles).toHaveLength(1)
    expect(bundlesFromRows(rows, '방').bundles).toEqual([])
  })
})

describe('splitEvenly', () => {
  it('splits into contiguous district blocks as evenly as possible', () => {
    const people = [person('a', 1), person('b', 1), person('c', 2), person('d', 2), person('e', 3)]
    const { assignment } = splitEvenly(people, [bundle('g1'), bundle('g2')], { keepExisting: false })
    expect(assignment).toEqual({ a: 'g1', b: 'g1', c: 'g1', d: 'g2', e: 'g2' })
  })

  it('orders by district rank, not input order', () => {
    const people = [person('z', 3), person('y', 1), person('x', 2), person('w', 1)]
    const { assignment } = splitEvenly(people, [bundle('g1'), bundle('g2')], { keepExisting: false })
    expect(assignment.y).toBe('g1')
    expect(assignment.w).toBe('g1')
    expect(assignment.x).toBe('g2')
    expect(assignment.z).toBe('g2')
  })

  it('keeps existing assignments and fills only the unassigned toward balance', () => {
    const people = [person('a', 1), person('b', 1), person('c', 2), person('d', 2)]
    const current = { a: 'g1', b: 'g1' }
    const { assignment } = splitEvenly(people.map((p) => ({ ...p, groupId: current[p.id as 'a' | 'b'] ?? null })), [bundle('g1'), bundle('g2')], { keepExisting: true })
    expect(assignment).toEqual({ a: 'g1', b: 'g1', c: 'g2', d: 'g2' })
  })

  it('redoes everyone when keepExisting is false', () => {
    const people = [person('a', 1), person('b', 1)].map((p) => ({ ...p, groupId: 'g1' }))
    const { assignment } = splitEvenly(people, [bundle('g1'), bundle('g2')], { keepExisting: false })
    expect(assignment).toEqual({ a: 'g1', b: 'g2' })
  })

  it('respects capacity and reports people who did not fit', () => {
    const people = [person('a', 1), person('b', 1), person('c', 1), person('d', 1), person('e', 1)]
    const { assignment, unplaced } = splitEvenly(people, [bundle('g1', 2), bundle('g2', 2)], { keepExisting: false })
    expect(Object.values(assignment).filter((g) => g === 'g1')).toHaveLength(2)
    expect(Object.values(assignment).filter((g) => g === 'g2')).toHaveLength(2)
    expect(unplaced).toEqual(['e'])
    expect(assignment.e).toBeNull()
  })

  it('counts existing members against capacity when keeping', () => {
    const people = [{ ...person('a', 1), groupId: 'g1' }, person('b', 1), person('c', 1)]
    const { assignment } = splitEvenly(people, [bundle('g1', 2), bundle('g2')], { keepExisting: true })
    expect(Object.values(assignment).filter((g) => g === 'g1')).toHaveLength(2)
    expect(assignment.a).toBe('g1')
  })

  it('treats an existing group that no longer exists as unassigned', () => {
    const { assignment } = splitEvenly([{ ...person('a', 1), groupId: 'gone' }], [bundle('g1')], { keepExisting: true })
    expect(assignment).toEqual({ a: 'g1' })
  })

  it('returns everyone unassigned when there are no bundles', () => {
    const { assignment, unplaced } = splitEvenly([person('a', 1)], [], { keepExisting: false })
    expect(assignment).toEqual({ a: null })
    expect(unplaced).toEqual(['a'])
  })

  it('does not mutate its inputs', () => {
    const people = [person('a', 1), person('b', 2)]
    const bundles = [bundle('g1'), bundle('g2')]
    const beforePeople = freeze(people)
    const beforeBundles = freeze(bundles)
    splitEvenly(people, bundles, { keepExisting: false })
    expect(people).toEqual(beforePeople)
    expect(bundles).toEqual(beforeBundles)
  })
})
