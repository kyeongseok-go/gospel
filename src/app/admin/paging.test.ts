import { describe, expect, it } from 'vitest'
import { chunk, pageInfo, PAGE_SIZE } from './paging'

describe('pageInfo', () => {
  it('computes range and neighbours for a middle page', () => {
    expect(pageInfo(120, 1)).toEqual({ pages: 3, from: 51, to: 100, hasPrev: true, hasNext: true })
  })
  it('clamps the last page range to total', () => {
    expect(pageInfo(120, 2)).toMatchObject({ from: 101, to: 120, hasNext: false })
  })
  it('handles an empty result', () => {
    expect(pageInfo(0, 0)).toEqual({ pages: 1, from: 0, to: 0, hasPrev: false, hasNext: false })
  })
  it('treats negative pages as the first page', () => {
    expect(pageInfo(10, -3).hasPrev).toBe(false)
  })
  it('uses 50 per page', () => {
    expect(PAGE_SIZE).toBe(50)
  })
})

describe('chunk', () => {
  it('splits into pieces of the given size without mutating', () => {
    const src = [1, 2, 3, 4, 5]
    expect(chunk(src, 2)).toEqual([[1, 2], [3, 4], [5]])
    expect(src).toEqual([1, 2, 3, 4, 5])
  })
  it('returns an empty list for empty input', () => {
    expect(chunk([], 2000)).toEqual([])
  })
  it('rejects a non-positive size', () => {
    expect(() => chunk([1], 0)).toThrow()
  })
})
