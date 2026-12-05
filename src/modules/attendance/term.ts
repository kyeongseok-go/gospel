// 임기(기수): 정기총회일~종료일. 보고서의 누적·비교 기준이 된다.
export interface Term {
  id: string
  name: string
  starts_on: string
  ends_on: string | null
}

/** today 를 포함하는 임기. 여러 개면 가장 늦게 시작한 것. */
export function currentTerm(terms: readonly Term[], today: string): Term | null {
  const covering = terms.filter((t) => t.starts_on <= today && (t.ends_on === null || t.ends_on >= today))
  return [...covering].sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0] ?? null
}

/** 임기 시작일부터 오늘(이미 끝난 임기면 종료일)까지 */
export function termRange(term: Term, today: string): { from: string; to: string } {
  const to = term.ends_on !== null && term.ends_on < today ? term.ends_on : today
  return { from: term.starts_on, to }
}
