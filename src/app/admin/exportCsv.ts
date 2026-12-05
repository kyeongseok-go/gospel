import type { ExportRow } from './types'

const STATUS_LABEL: Readonly<Record<string, string>> = {
  active: '재적',
  visitor: '방문',
  graduated: '졸업',
  left: '이탈',
}

export const statusLabel = (status: string): string => STATUS_LABEL[status] ?? status

const HEADER = ['이름', '구분', '상태', '구역', '상위'] as const
const FORMULA_START = /^[=+\-@\t\r]/

/** CSV 한 칸. 쉼표·따옴표·줄바꿈은 따옴표로 감싸고, 엑셀 수식으로 읽힐 시작 글자는 막는다. */
export function csvEscape(value: string | null): string {
  if (value === null || value === '') return ''
  const safe = FORMULA_START.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

/** 내보내기 행 → 2차원 배열(머리글 포함). xlsx 와 CSV 가 같이 쓴다. */
export function exportToAoa(rows: readonly ExportRow[]): string[][] {
  return [
    [...HEADER],
    ...rows.map((r) => [r.name, r.category ?? '', statusLabel(r.status), r.unitName, r.parentName ?? '']),
  ]
}

/** BOM 으로 시작하는 CSV 문자열(엑셀에서 한글이 깨지지 않게). 줄바꿈은 CRLF. */
export function exportToCsv(rows: readonly ExportRow[]): string {
  return '﻿' + exportToAoa(rows).map((line) => line.map(csvEscape).join(',') + '\r\n').join('')
}

/** 저장 파일 이름: 명단-단위-YYYYMMDD.확장자 (경로 문자는 _ 로). */
export function exportFileName(unitName: string, date: Date, extension: 'csv' | 'xlsx'): string {
  const safe = unitName.replace(/[\\/:*?"<>|]/g, '_').trim() || '전체'
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  return `명단-${safe}-${ymd}.${extension}`
}
