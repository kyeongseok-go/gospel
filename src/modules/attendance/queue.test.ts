import { describe, expect, it } from 'vitest'
import {
  EMPTY_QUEUE,
  itemKey,
  parseQueue,
  queueReducer,
  serializeQueue,
  waitingCount,
  type QueueItem,
} from './queue'

const base = { session: 's1', person: 'p1', mode: 'onsite' as const }
const item = (over: Partial<QueueItem> = {}): QueueItem => ({ ...base, key: 's1:p1', at: 1, attempts: 0, ...over })

describe('itemKey', () => {
  it('joins session and person', () => {
    expect(itemKey('s1', 'p1')).toBe('s1:p1')
  })
})

describe('queueReducer', () => {
  it('adds an item with zero attempts', () => {
    const next = queueReducer(EMPTY_QUEUE, { type: 'enqueue', item: { ...base, at: 5 } })
    expect(next.items).toEqual([item({ at: 5 })])
  })

  it('replaces the older item for the same person (last write wins)', () => {
    const first = queueReducer(EMPTY_QUEUE, { type: 'enqueue', item: { ...base, at: 1 } })
    const second = queueReducer(first, { type: 'enqueue', item: { ...base, mode: null, at: 2 } })
    expect(second.items).toHaveLength(1)
    expect(second.items[0]).toMatchObject({ mode: null, at: 2, attempts: 0 })
  })

  it('does not mutate the previous state', () => {
    const first = queueReducer(EMPTY_QUEUE, { type: 'enqueue', item: { ...base, at: 1 } })
    const snapshot = JSON.stringify(first)
    queueReducer(first, { type: 'enqueue', item: { ...base, person: 'p2', at: 2 } })
    queueReducer(first, { type: 'fail', key: 's1:p1', at: 1 })
    queueReducer(first, { type: 'settle', key: 's1:p1', at: 1 })
    expect(JSON.stringify(first)).toBe(snapshot)
    expect(EMPTY_QUEUE.items).toEqual([])
  })

  it('keeps insertion order for different people', () => {
    let state = queueReducer(EMPTY_QUEUE, { type: 'enqueue', item: { ...base, person: 'a', at: 1 } })
    state = queueReducer(state, { type: 'enqueue', item: { ...base, person: 'b', at: 2 } })
    expect(state.items.map((i) => i.person)).toEqual(['a', 'b'])
  })

  it('settle removes the item only when the stamp matches', () => {
    const state = { items: [item({ at: 2 })] }
    expect(queueReducer(state, { type: 'settle', key: 's1:p1', at: 1 }).items).toHaveLength(1)
    expect(queueReducer(state, { type: 'settle', key: 's1:p1', at: 2 }).items).toHaveLength(0)
  })

  it('fail increments attempts only when the stamp matches', () => {
    const state = { items: [item({ at: 2 })] }
    expect(queueReducer(state, { type: 'fail', key: 's1:p1', at: 1 }).items[0].attempts).toBe(0)
    expect(queueReducer(state, { type: 'fail', key: 's1:p1', at: 2 }).items[0].attempts).toBe(1)
  })

  it('returns the same state when nothing changes', () => {
    const state = { items: [item()] }
    expect(queueReducer(state, { type: 'settle', key: 'other', at: 1 })).toBe(state)
  })
})

describe('waitingCount', () => {
  it('counts only items that failed at least once', () => {
    const state = { items: [item({ attempts: 0 }), item({ key: 's1:p2', person: 'p2', attempts: 2 })] }
    expect(waitingCount(state)).toBe(1)
  })
})

describe('serialize / parse', () => {
  it('round-trips', () => {
    const state = { items: [item({ attempts: 3 })] }
    expect(parseQueue(serializeQueue(state))).toEqual(state)
  })

  it('returns an empty queue for broken input', () => {
    expect(parseQueue(null)).toBe(EMPTY_QUEUE)
    expect(parseQueue('not json')).toBe(EMPTY_QUEUE)
    expect(parseQueue('{"items":"x"}')).toBe(EMPTY_QUEUE)
  })

  it('drops malformed items but keeps good ones', () => {
    const raw = JSON.stringify({ items: [item(), { key: 'x' }, { ...item(), mode: 'weird' }] })
    expect(parseQueue(raw).items).toEqual([item()])
  })
})
