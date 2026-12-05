import { describe, expect, it } from 'vitest'
import { TEMPLATES, buildStudioPath, findTemplate } from './templates'

describe('TEMPLATES', () => {
  it('has the five templates in display order', () => {
    expect(TEMPLATES.map((t) => t.id)).toEqual(['registrants', 'week', 'board', 'boarding', 'poster'])
  })
  it('marks table templates and what they need', () => {
    expect(findTemplate('week')).toMatchObject({ needsEvent: false, needsWeek: true, isTable: true })
    expect(findTemplate('poster')).toMatchObject({ needsEvent: true, needsWeek: false, isTable: false })
    expect(findTemplate('registrants')?.isTable).toBe(true)
  })
  it('returns undefined for an unknown id', () => {
    expect(findTemplate('nope')).toBeUndefined()
    expect(findTemplate(undefined)).toBeUndefined()
  })
})

describe('buildStudioPath', () => {
  it('builds the preview address with only filled params', () => {
    expect(buildStudioPath('week', { unit: 'u1', sunday: '2026-12-06' })).toBe('/studio/week?unit=u1&sunday=2026-12-06')
    expect(buildStudioPath('registrants', { unit: 'u1', event: 'e1', sunday: '' })).toBe('/studio/registrants?unit=u1&event=e1')
  })
  it('builds the home address when the template is null', () => {
    expect(buildStudioPath(null, { unit: 'u 1' })).toBe('/studio?unit=u%201')
  })
})
