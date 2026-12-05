import { describe, expect, it } from 'vitest'
import { balanceColumns } from './columns'

describe('balanceColumns', () => {
  it('puts each item into the currently lightest column, keeping order inside a column', () => {
    const items = [{ id: 'a', w: 5 }, { id: 'b', w: 1 }, { id: 'c', w: 1 }, { id: 'd', w: 1 }]
    const columns = balanceColumns(items, 2, (i) => i.w)
    expect(columns.map((c) => c.map((i) => i.id))).toEqual([['a'], ['b', 'c', 'd']])
  })
  it('breaks ties toward the left column', () => {
    expect(balanceColumns([1, 2], 2, () => 1)).toEqual([[1], [2]])
  })
  it('returns empty columns for no items and one column when count is below one', () => {
    expect(balanceColumns([], 2, () => 1)).toEqual([[], []])
    expect(balanceColumns([1, 2], 0, () => 1)).toEqual([[1, 2]])
  })
  it('does not change the input array', () => {
    const items = Object.freeze([1, 2, 3])
    expect(() => balanceColumns(items, 2, () => 1)).not.toThrow()
  })
})
