import { describe, expect, it } from 'vitest'
import { sundayOf, recentSundays, isEditable, latestServiceDate } from './week'

describe('sundayOf', () => {
  it('maps monday..sunday to that sunday', () => {
    expect(sundayOf('2026-11-30')).toBe('2026-12-06')
    expect(sundayOf('2026-12-04')).toBe('2026-12-06')
    expect(sundayOf('2026-12-06')).toBe('2026-12-06')
  })
  it('crosses month and year boundaries', () => {
    expect(sundayOf('2026-12-28')).toBe('2027-01-03')
  })
})

describe('recentSundays', () => {
  it('lists sundays newest first', () => {
    expect(recentSundays('2026-12-06', 3)).toEqual(['2026-12-06', '2026-11-29', '2026-11-22'])
  })
})

describe('isEditable', () => {
  it('allows within 42 days only', () => {
    expect(isEditable('2026-10-25', '2026-12-06')).toBe(true)
    expect(isEditable('2026-10-24', '2026-12-06')).toBe(false)
  })
})

describe('latestServiceDate', () => {
  it('returns today when weekday matches, otherwise the last one', () => {
    expect(latestServiceDate('2026-12-06', 0)).toBe('2026-12-06')
    expect(latestServiceDate('2026-12-07', 0)).toBe('2026-12-06')
    expect(latestServiceDate('2026-12-06', 5)).toBe('2026-12-04')
  })
})
