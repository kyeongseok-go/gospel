// 주차는 월~일(Asia/Seoul), 그 주 일요일 날짜로 식별한다. 날짜는 'YYYY-MM-DD' 문자열로만 다룬다.
const DAY_MS = 86_400_000
export const EDIT_WINDOW_DAYS = 42

function toUtc(date: string): number {
  const [y, m, d] = date.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  return fromUtc(toUtc(date) + days * DAY_MS)
}

export function sundayOf(date: string): string {
  const weekday = new Date(toUtc(date)).getUTCDay()
  return addDays(date, weekday === 0 ? 0 : 7 - weekday)
}

export function recentSundays(today: string, count: number): string[] {
  const latest = sundayOf(today)
  return Array.from({ length: count }, (_, i) => addDays(latest, -7 * i))
}

export function isEditable(sessionDate: string, today: string): boolean {
  return toUtc(today) - toUtc(sessionDate) <= EDIT_WINDOW_DAYS * DAY_MS
}

/** 서울 기준 오늘 날짜 */
export function seoulToday(now: Date = new Date()): string {
  return fromUtc(now.getTime() + 9 * 3_600_000)
}

/** 오늘 또는 그 이전의 가장 가까운 weekday(0=일) 날짜 — 예배 화면의 기본 회차 */
export function latestServiceDate(today: string, weekday: number): string {
  const current = new Date(toUtc(today)).getUTCDay()
  return addDays(today, -((current - weekday + 7) % 7))
}
