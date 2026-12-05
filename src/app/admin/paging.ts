export const PAGE_SIZE = 50

export interface PageInfo {
  pages: number
  from: number
  to: number
  hasPrev: boolean
  hasNext: boolean
}

/** 0부터 세는 page 의 표시 범위(1부터)와 이전·다음 여부. */
export function pageInfo(total: number, page: number, size: number = PAGE_SIZE): PageInfo {
  const safePage = Math.max(0, page)
  const pages = Math.max(1, Math.ceil(total / size))
  const from = total === 0 ? 0 : safePage * size + 1
  const to = Math.min(total, (safePage + 1) * size)
  return { pages, from, to: total === 0 ? 0 : to, hasPrev: safePage > 0, hasNext: to < total }
}

/** 배열을 size 개씩 자른다(원본은 그대로). */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (size <= 0) throw new Error('size 는 1 이상이어야 합니다')
  const out: T[][] = []
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size))
  return out
}
