import { describe, expect, it } from 'vitest'
import { defaultServiceDate, isIsoDate, serviceDateOptions } from './services'

describe('serviceDateOptions', () => {
  it('lists six weekly dates for the weekday, newest first', () => {
    const dates = serviceDateOptions('2026-12-06', 0)
    expect(dates).toHaveLength(6)
    expect(dates[0]).toBe('2026-12-06')
    expect(dates[5]).toBe('2026-11-01')
  })
  it('anchors on the latest matching weekday', () => {
    expect(serviceDateOptions('2026-12-07', 3)[0]).toBe('2026-12-02')
  })
  it('includes an extra date once, in order', () => {
    const dates = serviceDateOptions('2026-12-06', 0, '2026-09-06')
    expect(dates).toContain('2026-09-06')
    expect(dates.at(-1)).toBe('2026-09-06')
    expect(serviceDateOptions('2026-12-06', 0, '2026-12-06')).toHaveLength(6)
  })
})

describe('defaultServiceDate', () => {
  it('matches the first option', () => {
    expect(defaultServiceDate('2026-12-06', 5)).toBe('2026-12-04')
  })
})

describe('isIsoDate', () => {
  it('accepts only real YYYY-MM-DD dates', () => {
    expect(isIsoDate('2026-12-06')).toBe(true)
    expect(isIsoDate('2026-13-06')).toBe(false)
    expect(isIsoDate('12/6')).toBe(false)
    expect(isIsoDate(null)).toBe(false)
  })
})
