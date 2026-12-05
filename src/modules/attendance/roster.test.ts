import { describe, expect, it } from 'vitest'
import { applyPending, nextTapMode, tallyRoster, withMode } from './roster'
import type { QueueItem } from './queue'
import type { RosterRow } from './types'

const row = (id: string, mode: RosterRow['mode'] = null): RosterRow => ({
  person_id: id,
  name: `이름${id}`,
  category: null,
  status: 'active',
  mode,
})

describe('tallyRoster', () => {
  it('counts onsite, online and unmarked', () => {
    const rows = [row('1', 'onsite'), row('2', 'onsite'), row('3', 'online'), row('4'), row('5')]
    expect(tallyRoster(rows)).toEqual({ onsite: 2, online: 1, unmarked: 2 })
  })
  it('handles an empty roster', () => {
    expect(tallyRoster([])).toEqual({ onsite: 0, online: 0, unmarked: 0 })
  })
})

describe('nextTapMode', () => {
  it('toggles unmarked to onsite and anything marked back to unmarked', () => {
    expect(nextTapMode(null, ['onsite', 'online'])).toBe('onsite')
    expect(nextTapMode('onsite', ['onsite', 'online'])).toBeNull()
    expect(nextTapMode('online', ['onsite', 'online'])).toBeNull()
  })
  it('falls back to the first allowed mode when onsite is not allowed', () => {
    expect(nextTapMode(null, ['online'])).toBe('online')
  })
})

describe('withMode', () => {
  it('returns a new roster with only that person changed', () => {
    const rows = [row('1'), row('2')]
    const next = withMode(rows, '2', 'online')
    expect(next.map((r) => r.mode)).toEqual([null, 'online'])
    expect(rows.map((r) => r.mode)).toEqual([null, null])
    expect(next[0]).toBe(rows[0])
  })
})

describe('applyPending', () => {
  const pending = (over: Partial<QueueItem>): QueueItem => ({
    key: 's1:1',
    session: 's1',
    person: '1',
    mode: 'onsite',
    at: 1,
    attempts: 1,
    ...over,
  })

  it('overlays queued values for this session only', () => {
    const rows = [row('1'), row('2', 'online')]
    const items = [pending({}), pending({ key: 's1:2', person: '2', mode: null }), pending({ key: 's2:1', session: 's2', mode: 'online' })]
    expect(applyPending(rows, items, 's1').map((r) => r.mode)).toEqual(['onsite', null])
  })

  it('returns the same roster when nothing is pending', () => {
    const rows = [row('1')]
    expect(applyPending(rows, [], 's1')).toBe(rows)
  })
})
