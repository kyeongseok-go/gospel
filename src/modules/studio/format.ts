// 날짜·시각 표기와 파일 이름. 모두 순수 함수이고 서울 시각을 쓴다.
import { formatDateLabel } from '../attendance/texts'

const SEOUL_OFFSET_MS = 9 * 3_600_000
const MAX_LABEL_LENGTH = 40
const MAX_SHEET_NAME = 31
const FILE_PREFIX = '가스펠'

const pad = (n: number): string => String(n).padStart(2, '0')

function seoul(ms: number) {
  const d = new Date(ms + SEOUL_OFFSET_MS)
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  }
}

const dateText = (t: ReturnType<typeof seoul>): string => `${t.year}-${pad(t.month)}-${pad(t.day)}`

/** '기준 시각 2026-12-06 14:07' — 모든 이미지·표에 찍는다. */
export function formatStamp(now: Date): string {
  const t = seoul(now.getTime())
  return `기준 시각 ${dateText(t)} ${pad(t.hour)}:${pad(t.minute)}`
}

/** 파일 이름에 넣는 '20261206-1407' */
export function stampForFile(now: Date): string {
  const t = seoul(now.getTime())
  return `${t.year}${pad(t.month)}${pad(t.day)}-${pad(t.hour)}${pad(t.minute)}`
}

/** 행사 마감 표기: '마감 12/20(일) 18:00' */
export function formatDeadline(iso: string | null): string {
  if (!iso) return '마감 없음'
  const ms = new Date(iso).getTime()
  if (Number.isNaN(ms)) return '마감 없음'
  const t = seoul(ms)
  return `마감 ${formatDateLabel(dateText(t))} ${pad(t.hour)}:${pad(t.minute)}`
}

const FILE_FORBIDDEN = /[\\/:*?"<>|\s]+/g

function filePart(text: string): string {
  return text.replace(FILE_FORBIDDEN, '_').replace(/^_+|_+$/g, '')
}

export interface FileNameInput {
  template: string
  label: string
  now: Date
  ext: 'png' | 'xlsx' | 'csv'
}

/** '가스펠_신청자_명단_행사제목_20261206-1407.png' */
export function buildFileName({ template, label, now, ext }: FileNameInput): string {
  const parts = [FILE_PREFIX, filePart(template), filePart(label).slice(0, MAX_LABEL_LENGTH), stampForFile(now)]
  return `${parts.filter(Boolean).join('_')}.${ext}`
}

/** 엑셀 시트 이름: 금지 문자를 바꾸고 31자로 자른다. */
export function safeSheetName(name: string): string {
  const cleaned = name.replace(/[[\]:*?/\\]/g, '_').trim().slice(0, MAX_SHEET_NAME)
  return cleaned || '시트'
}
