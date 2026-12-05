import { useState } from 'react'
import { toCsv } from '../studio/csv'
import { downloadBlob } from '../studio/download'
import { buildFileName, formatStamp } from '../studio/format'
import { buildWorkbookBytes } from '../studio/workbook'
import { errorMessage } from './api'
import { registrationSheet } from './registrationExport'
import type { EventRow, RegistrationRow } from './types'

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

interface ExportButtonsProps {
  event: EventRow
  /** 지금 필터에 보이는 행만 내보낸다. */
  rows: readonly RegistrationRow[]
}

/** 신청 표를 엑셀·CSV(BOM) 로 내려받는다. studio 의 내보내기 도구를 그대로 쓴다. */
export function ExportButtons({ event, rows }: ExportButtonsProps) {
  const [error, setError] = useState<string | null>(null)

  async function run(ext: 'xlsx' | 'csv') {
    setError(null)
    try {
      const now = new Date()
      const sheet = registrationSheet({ title: event.title, stamp: formatStamp(now), questions: event.questions, rows })
      const fileName = buildFileName({ template: '신청자 명단', label: event.title, now, ext })
      if (ext === 'csv') downloadBlob(new Blob([toCsv([sheet])], { type: 'text/csv;charset=utf-8' }), fileName)
      else downloadBlob(new Blob([(await buildWorkbookBytes([sheet])) as BlobPart], { type: XLSX_TYPE }), fileName)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="inline-actions export-actions">
      <button type="button" className="btn" onClick={() => void run('csv')}>
        CSV 내려받기
      </button>
      <button type="button" className="btn" onClick={() => void run('xlsx')}>
        엑셀 내려받기
      </button>
      {error && (
        <span role="alert" className="error">
          {error}
        </span>
      )}
    </div>
  )
}
