// 행사 규칙 순수 함수: 마감 판정, 일시·장소 표시, 회신 독촉 문구, 사람 연결 후보 표시.
import type { EventKind, MatchState } from './types'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const
const pad = (n: number) => String(n).padStart(2, '0')

/** 마감 일시가 지났는가. 마감이 없거나 읽을 수 없으면 열려 있다고 본다. */
export function isPastDeadline(event: { deadline: string | null }, now: number): boolean {
  if (event.deadline === null) return false
  const at = Date.parse(event.deadline)
  return !Number.isNaN(at) && now > at
}

/** 서버가 "정원이 차서 신청이 마감" 으로 거절했는가(close_when_full). */
export function isFullClosedError(message: string): boolean {
  return message.includes('정원이 차서')
}

/** 신청 화면 상단의 "12월 20일(일) 10:00 · 장소" 한 줄. 둘 다 없으면 null. */
export function formatSchedule(startsAt: string | null | undefined, place: string | null | undefined): string | null {
  const parts: string[] = []
  if (startsAt) {
    const d = new Date(startsAt)
    if (!Number.isNaN(d.getTime())) {
      parts.push(`${d.getMonth() + 1}월 ${d.getDate()}일(${WEEKDAYS[d.getDay()]}) ${pad(d.getHours())}:${pad(d.getMinutes())}`)
    }
  }
  if (place && place.trim() !== '') parts.push(place.trim())
  return parts.length > 0 ? parts.join(' · ') : null
}

/** 미회신 교구 독촉 문구. 교구가 없으면 빈 문자열. */
export function buildReplyReminder(title: string, districtNames: readonly string[], deadline: string | null): string {
  if (districtNames.length === 0) return ''
  const d = deadline ? new Date(deadline) : null
  const until = d && !Number.isNaN(d.getTime()) ? `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad(d.getHours())}:${pad(d.getMinutes())}까지 ` : ''
  return `[${title}] 아직 회신하지 않은 교구: ${districtNames.join(', ')}. ${until}회신해 주세요.`
}

/** 명단 밖·동명이인 확인 신청만 사람 연결 버튼을 보인다. */
export function canLinkPerson(match: MatchState): boolean {
  return match !== 'matched'
}

export interface PersonCandidate {
  person_id: string
  name: string
  unit_name: string
}

export function formatCandidate(candidate: PersonCandidate): string {
  return candidate.unit_name ? `${candidate.name} · ${candidate.unit_name}` : candidate.name
}

export function kindLabel(kind: EventKind | undefined): string {
  return kind === 'reply' ? '회신 받기' : '행사'
}

/** 동의 문구와 화면이 같은 문장을 쓰도록 한곳에 둔다(서버 frm_anonymize_expired 와 같다). */
export function retentionText(): string {
  return '행사 종료 후 1년, 이후 이름·응답을 지우고 인원 집계만 남깁니다'
}
