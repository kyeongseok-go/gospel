// 템플릿 데이터 불러오기. 다른 모듈의 api 함수를 그대로 쓴다(읽기 전용).
import { recentSundays, seoulToday } from '../../core/week'
import { fetchWeekReport } from '../attendance/api'
import { pivotWeekReport } from '../attendance/pivot'
import { fetchGroups } from '../forms/assign/api'
import { assignedChoiceGroups } from './assigned'
import { fetchEvent, fetchEventsOfUnit, fetchRegistrations, fetchSummary } from '../forms/api'
import { buildEventLinks } from '../forms/links'
import type { StudioData } from './data'
import { groupByChoice, groupByDistrict, pickChoiceQuestion } from './group'
import type { StudioParams, TemplateId } from './types'

export { fetchEventsOfUnit }

/** 가장 최근 일요일(서울 기준) */
export const latestSunday = (): string => recentSundays(seoulToday(), 1)[0]

async function resolveEvent(params: StudioParams) {
  const id = params.event ?? (await fetchEventsOfUnit(params.unit))[0]?.id
  if (!id) throw new Error('이 단위에는 아직 행사가 없어요. 행사를 먼저 만들어 주세요.')
  const event = await fetchEvent(id)
  if (!event) throw new Error('행사를 찾을 수 없어요. 주소를 다시 확인해 주세요.')
  return event
}

export async function loadStudioData(template: TemplateId, params: StudioParams): Promise<StudioData> {
  if (template === 'week') {
    const sunday = params.sunday ?? latestSunday()
    return { kind: 'week', sunday, table: pivotWeekReport(await fetchWeekReport(params.unit, sunday)) }
  }
  const event = await resolveEvent(params)
  switch (template) {
    case 'registrants':
      return { kind: 'registrants', event, groups: groupByDistrict(await fetchRegistrations(event.id)) }
    case 'board':
      return { kind: 'board', event, summary: await fetchSummary(event.id) }
    case 'boarding': {
      const [rows, groupRows] = await Promise.all([fetchRegistrations(event.id), fetchGroups(event.id).catch(() => [])])
      // 수동 배정 결과가 있으면 그것을 그대로 그린다. 없을 때만 선택형 답변 기준.
      const assigned = assignedChoiceGroups(groupRows, rows)
      if (assigned) return { kind: 'boarding', event, question: null, questions: [], groups: assigned.groups, assignedLabel: assigned.label }
      const question = pickChoiceQuestion(event.questions, params.question)
      return { kind: 'boarding', event, question, questions: event.questions, groups: question ? groupByChoice(rows, question) : [] }
    }
    case 'poster':
      return { kind: 'poster', event, link: buildEventLinks(window.location, event.id).register }
  }
}
