import { describe, expect, it } from 'vitest'
import {
  buildReplyReminder,
  canLinkPerson,
  formatCandidate,
  formatSchedule,
  isFullClosedError,
  isPastDeadline,
  kindLabel,
  retentionText,
} from './eventRules'

describe('isPastDeadline', () => {
  const now = Date.parse('2026-12-10T12:00:00Z')
  it('마감이 없으면 열려 있다', () => {
    expect(isPastDeadline({ deadline: null }, now)).toBe(false)
  })
  it('마감 시각이 지났으면 닫혔다', () => {
    expect(isPastDeadline({ deadline: '2026-12-10T11:59:59Z' }, now)).toBe(true)
  })
  it('마감 시각 전이면 열려 있다', () => {
    expect(isPastDeadline({ deadline: '2026-12-10T12:00:01Z' }, now)).toBe(false)
  })
  it('읽을 수 없는 마감은 닫지 않는다', () => {
    expect(isPastDeadline({ deadline: 'zzz' }, now)).toBe(false)
  })
})

describe('isFullClosedError', () => {
  it('정원 마감 오류만 가려낸다', () => {
    expect(isFullClosedError('정원이 차서 신청이 마감됐습니다')).toBe(true)
    expect(isFullClosedError('신청이 마감됐습니다')).toBe(false)
    expect(isFullClosedError('통신이 끊겼어요')).toBe(false)
  })
})

describe('formatSchedule', () => {
  it('일시와 장소를 한 줄로 만든다', () => {
    const iso = new Date(2026, 11, 20, 10, 5).toISOString()
    expect(formatSchedule(iso, '본당')).toBe('12월 20일(일) 10:05 · 본당')
  })
  it('둘 중 하나만 있어도 보여 준다', () => {
    expect(formatSchedule(null, '본당')).toBe('본당')
    expect(formatSchedule(new Date(2026, 11, 20, 9, 0).toISOString(), null)).toBe('12월 20일(일) 09:00')
  })
  it('둘 다 없으면 null', () => {
    expect(formatSchedule(null, null)).toBeNull()
    expect(formatSchedule(null, '  ')).toBeNull()
  })
})

describe('buildReplyReminder', () => {
  it('미회신 교구를 나열한 독촉 문구를 만든다', () => {
    const text = buildReplyReminder('수련회 참석 회신', ['1교구', '3교구'], new Date(2026, 11, 20, 18, 0).toISOString())
    expect(text).toContain('수련회 참석 회신')
    expect(text).toContain('1교구, 3교구')
    expect(text).toContain('12월 20일')
  })
  it('마감이 없으면 날짜 문구를 뺀다', () => {
    expect(buildReplyReminder('회신', ['1교구'], null)).not.toContain('까지')
  })
  it('미회신 교구가 없으면 빈 문자열', () => {
    expect(buildReplyReminder('회신', [], null)).toBe('')
  })
})

describe('canLinkPerson / formatCandidate', () => {
  it('명단 밖·확인 필요 신청만 사람 연결을 보인다', () => {
    expect(canLinkPerson('unlisted')).toBe(true)
    expect(canLinkPerson('ambiguous')).toBe(true)
    expect(canLinkPerson('matched')).toBe(false)
  })
  it('후보를 이름 · 소속으로 보여 준다', () => {
    expect(formatCandidate({ person_id: 'p', name: '김하나', unit_name: '2구역' })).toBe('김하나 · 2구역')
    expect(formatCandidate({ person_id: 'p', name: '김하나', unit_name: '' })).toBe('김하나')
  })
})

describe('kindLabel / retentionText', () => {
  it('종류 이름', () => {
    expect(kindLabel('reply')).toBe('회신 받기')
    expect(kindLabel('event')).toBe('행사')
    expect(kindLabel(undefined)).toBe('행사')
  })
  it('보유 기간 문구에 1년과 집계만 남김이 들어 있다', () => {
    expect(retentionText()).toBe('행사 종료 후 1년, 이후 이름·응답을 지우고 인원 집계만 남깁니다')
  })
})
