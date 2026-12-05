import { describe, expect, it } from 'vitest'
import { buildPoster } from './poster'
import type { EventRow } from '../forms/types'

const event: EventRow = {
  id: 'e1',
  org_unit_id: 'u1',
  title: '성령대망회',
  description: '갈 때 이동수단을 알려 주세요.\n\n귀가 하차 지역도요.',
  questions: [],
  deadline: '2026-12-20T09:00:00Z',
  capacity: 120,
}

describe('buildPoster', () => {
  it('takes title, deadline and link from the event', () => {
    const poster = buildPoster(event, 'https://x.test/#/e/e1', '기준 시각 2026-12-06 14:07')
    expect(poster).toMatchObject({
      title: '성령대망회',
      deadline: '마감 12/20(일) 18:00',
      capacityText: '정원 120명',
      link: 'https://x.test/#/e/e1',
      stamp: '기준 시각 2026-12-06 14:07',
    })
  })
  it('splits the description into trimmed paragraphs without blanks', () => {
    expect(buildPoster(event, 'l', 's').paragraphs).toEqual(['갈 때 이동수단을 알려 주세요.', '귀가 하차 지역도요.'])
  })
  it('has no capacity text without a capacity and no deadline text for null', () => {
    const poster = buildPoster({ ...event, capacity: null, deadline: null, description: '' }, 'l', 's')
    expect(poster.capacityText).toBeNull()
    expect(poster.deadline).toBe('마감 없음')
    expect(poster.paragraphs).toEqual([])
  })
  it('does not mutate the event', () => {
    const copy = JSON.stringify(event)
    buildPoster(event, 'l', 's')
    expect(JSON.stringify(event)).toBe(copy)
  })
})
