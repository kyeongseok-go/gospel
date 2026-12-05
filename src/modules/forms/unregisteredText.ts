// 미신청자 단톡방 안내 문구(순수 함수).

const SEOUL_CLOCK = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false })

/** 서울 시각 HH:MM */
export function formatClock(at: Date): string {
  return SEOUL_CLOCK.format(at)
}

export interface UnregisteredTextInput {
  eventTitle: string
  districtName: string
  names: readonly string[]
  at: Date
}

/** "<행사명> 아직 신청 안 한 분(교구 n명): 이름, 이름… (기준 시각 HH:MM)" */
export function unregisteredAnnouncement({ eventTitle, districtName, names, at }: UnregisteredTextInput): string {
  const title = eventTitle.trim()
  const head = `${title ? `${title} ` : ''}아직 신청 안 한 분(${districtName} ${names.length}명)`
  const body = names.length === 0 ? '모두 신청했어요' : names.join(', ')
  return `${head}: ${body} (기준 시각 ${formatClock(at)})`
}
