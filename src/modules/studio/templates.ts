// 템플릿 5종 목록과 주소 만들기.
import type { StudioParams, TemplateId, TemplateInfo } from './types'

export const TEMPLATES: readonly TemplateInfo[] = [
  { id: 'registrants', name: '신청자 명단', description: '교구별 이름 목록. 대기는 표시해요.', needsEvent: true, needsWeek: false, isTable: true },
  { id: 'week', name: '주간 출석 보고', description: '교구 × 예배(현장·온라인) 표와 합계.', needsEvent: false, needsWeek: true, isTable: true },
  { id: 'board', name: '신청 현황판', description: '교구별 인원과 선택지별 인원. 이름은 넣지 않아요.', needsEvent: true, needsWeek: false, isTable: true },
  { id: 'boarding', name: '호차·조 배정표', description: '선택지별 탑승 명단.', needsEvent: true, needsWeek: false, isTable: true },
  { id: 'poster', name: '일정 포스터', description: '행사 제목·설명·마감·신청 링크.', needsEvent: true, needsWeek: false, isTable: false },
]

export function findTemplate(id: string | undefined): TemplateInfo | undefined {
  return TEMPLATES.find((t) => t.id === id)
}

const encode = encodeURIComponent

/** template 이 null 이면 템플릿 고르기 화면, 아니면 미리보기 화면 주소. 빈 값은 뺀다. */
export function buildStudioPath(template: TemplateId | null, params: StudioParams): string {
  const query = [
    ['unit', params.unit],
    ['event', params.event],
    ['sunday', params.sunday],
    ['question', params.question],
  ]
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encode(value as string)}`)
    .join('&')
  return `/studio${template ? `/${template}` : ''}?${query}`
}
