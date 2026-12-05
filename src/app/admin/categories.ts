const MAX_CATEGORY_LENGTH = 20

export interface ParsedCategories {
  names: string[]
  /** 20자를 넘어 저장할 수 없는 항목 */
  tooLong: string[]
}

/** 쉼표·줄바꿈으로 적은 구분 목록을 정리한다(공백 제거, 빈 칸·중복 제거, 순서 유지). */
export function parseCategoryText(text: string): ParsedCategories {
  const seen = new Set<string>()
  const names: string[] = []
  for (const piece of text.split(/[,\n，、]/)) {
    const name = piece.replace(/\s+/g, ' ').trim()
    if (name === '' || seen.has(name)) continue
    seen.add(name)
    names.push(name)
  }
  return { names, tooLong: names.filter((n) => n.length > MAX_CATEGORY_LENGTH) }
}
