// 예배 회차 날짜 계산. 기본은 가장 가까운 지난 해당 요일, 선택지는 최근 6주.
import { addDays, latestServiceDate } from '../../core/week'

export const SERVICE_WEEKS = 6

export function isIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function defaultServiceDate(today: string, weekday: number): string {
  return latestServiceDate(today, weekday)
}

/** 최신순 6개 날짜. extra(주소로 받은 오래된 날짜)가 목록에 없으면 맨 뒤에 붙인다. */
export function serviceDateOptions(today: string, weekday: number, extra?: string | null): string[] {
  const latest = defaultServiceDate(today, weekday)
  const dates = Array.from({ length: SERVICE_WEEKS }, (_, i) => addDays(latest, -7 * i))
  return extra && !dates.includes(extra) ? [...dates, extra] : dates
}
