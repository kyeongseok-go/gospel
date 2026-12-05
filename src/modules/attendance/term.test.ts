import { describe, expect, it } from 'vitest'
import { currentTerm, termRange, type Term } from './term'

const terms: readonly Term[] = [
  { id: 't28', name: '28대', starts_on: '2025-01-05', ends_on: '2025-12-28' },
  { id: 't29', name: '29대', starts_on: '2026-01-04', ends_on: null },
]

describe('currentTerm', () => {
  it('picks the term containing today', () => {
    expect(currentTerm(terms, '2026-12-06')?.name).toBe('29대')
    expect(currentTerm(terms, '2025-06-01')?.name).toBe('28대')
  })
  it('returns null when no term covers today', () => {
    expect(currentTerm(terms, '2024-06-01')).toBeNull()
  })
  it('does not mutate input', () => {
    const copy = JSON.stringify(terms)
    currentTerm(terms, '2026-12-06')
    expect(JSON.stringify(terms)).toBe(copy)
  })
})

describe('termRange', () => {
  it('runs from term start to today (or term end)', () => {
    expect(termRange(terms[1], '2026-12-06')).toEqual({ from: '2026-01-04', to: '2026-12-06' })
    expect(termRange(terms[0], '2026-12-06')).toEqual({ from: '2025-01-05', to: '2025-12-28' })
  })
})
