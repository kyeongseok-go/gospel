// 일정 포스터 한 종류의 글. 자유 편집은 없고, 행사 데이터가 그대로 들어간다.
import { formatDeadline } from './format'
import type { EventRow } from '../forms/types'

export interface PosterModel {
  title: string
  paragraphs: string[]
  deadline: string
  capacityText: string | null
  link: string
  stamp: string
}

export function buildPoster(event: EventRow, link: string, stamp: string): PosterModel {
  return {
    title: event.title,
    paragraphs: event.description
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line !== ''),
    deadline: formatDeadline(event.deadline),
    capacityText: event.capacity === null ? null : `정원 ${event.capacity}명`,
    link,
    stamp,
  }
}
