import { describe, expect, it } from 'vitest'
import { parseCategoryText } from './categories'

describe('parseCategoryText', () => {
  it('splits on commas and newlines, trimming and dropping blanks and duplicates', () => {
    expect(parseCategoryText('실원, 새신자\n  실원 \n\n집사,').names).toEqual(['실원', '새신자', '집사'])
  })
  it('flags names over 20 characters', () => {
    const long = '가'.repeat(21)
    expect(parseCategoryText(`실원,${long}`).tooLong).toEqual([long])
  })
  it('returns empty lists for blank text', () => {
    expect(parseCategoryText('  \n ,')).toEqual({ names: [], tooLong: [] })
  })
})
