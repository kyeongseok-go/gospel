// studio 모듈 공용 타입. 표로 내보내는 데이터는 모두 이 모양으로 모은다.
export type Cell = string | number

/** 엑셀 시트 한 장 = CSV 한 덩어리. rows 의 첫 줄은 제목, 둘째 줄은 기준 시각이다. */
export interface SheetData {
  name: string
  rows: Cell[][]
}

export type TemplateId = 'registrants' | 'board' | 'week' | 'boarding' | 'poster'

export interface TemplateInfo {
  id: TemplateId
  name: string
  description: string
  /** 행사를 골라야 하는가 */
  needsEvent: boolean
  /** 주차를 골라야 하는가 */
  needsWeek: boolean
  /** 엑셀·CSV 로도 내보내는 표 템플릿인가 */
  isTable: boolean
}

export interface StudioParams {
  unit: string
  event?: string
  sunday?: string
  /** 호차·조 배정표에서 고른 질문 id */
  question?: string
}
