import { describe, expect, it } from 'vitest'
import { formatClock, unregisteredAnnouncement } from './unregisteredText'

describe('formatClock', () => {
  it('formats a date as HH:MM in Asia/Seoul', () => {
    expect(formatClock(new Date('2026-12-06T05:07:00Z'))).toBe('14:07')
  })
})

describe('unregisteredAnnouncement', () => {
  const at = new Date('2026-12-06T05:07:00Z')

  it('lists names with count, district and as-of time', () => {
    expect(unregisteredAnnouncement({ eventTitle: '겨울 수련회', districtName: '달란트', names: ['김하나', '이둘'], at })).toBe(
      '겨울 수련회 아직 신청 안 한 분(달란트 2명): 김하나, 이둘 (기준 시각 14:07)',
    )
  })

  it('says everyone registered when the list is empty', () => {
    expect(unregisteredAnnouncement({ eventTitle: '겨울 수련회', districtName: '달란트', names: [], at })).toBe(
      '겨울 수련회 아직 신청 안 한 분(달란트 0명): 모두 신청했어요 (기준 시각 14:07)',
    )
  })

  it('omits the title prefix when the title is unknown', () => {
    expect(unregisteredAnnouncement({ eventTitle: '', districtName: '므나', names: ['박셋'], at })).toBe(
      '아직 신청 안 한 분(므나 1명): 박셋 (기준 시각 14:07)',
    )
  })
})
