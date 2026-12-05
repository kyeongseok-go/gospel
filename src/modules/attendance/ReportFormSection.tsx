import { useMemo, useState } from 'react'
import { CopyButton } from './CopyButton'
import { buildReportForms, buildReportText, type FormTable } from './reportForm'
import { formatSeoulStamp } from './texts'
import type { WeekReportRow } from './types'
import './attendance.css'

function FormTableView({ caption, table, withNote }: { caption: string; table: FormTable; withNote?: boolean }) {
  return (
    <div className="table-wrap">
      <table className="data att-form">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">교구</th>
            {table.heads.map((h) => (
              <th key={h} scope="col" className="num">
                {h}
              </th>
            ))}
            {withNote && <th scope="col">참고</th>}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.districtId}>
              <th scope="row">{row.districtName}</th>
              {row.values.map((v, i) => (
                <td key={table.heads[i]} className="num">
                  {v}
                </td>
              ))}
              {withNote && <td />}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">합계</th>
            {table.totals.map((v, i) => (
              <td key={table.heads[i]} className="num">
                {v}
              </td>
            ))}
            {withNote && <td />}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

/** 현행 시트 양식 그대로 보여 주는 보고 양식(주일·금요·특별). 비고는 저장하지 않고 복사 글에만 넣는다. */
export function ReportFormSection({ sunday, rows }: { sunday: string; rows: readonly WeekReportRow[] }) {
  const [note, setNote] = useState('')
  const forms = useMemo(() => buildReportForms(rows), [rows])
  if (forms.sunday.rows.length === 0) return null

  return (
    <section className="att-report-form" aria-labelledby="att-report-form-h">
      <h2 id="att-report-form-h">보고 양식</h2>
      <FormTableView caption="주일 보고" table={forms.sunday} withNote />
      <FormTableView caption="금요성령대망회 보고" table={forms.friday} />
      {forms.special && <FormTableView caption="특별예배 보고" table={forms.special} />}
      <div className="field">
        <label htmlFor="att-report-note">비고 (저장하지 않고, 복사하는 글에만 들어가요)</label>
        <textarea id="att-report-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <CopyButton
        label="보고 양식 텍스트 복사"
        getText={() => buildReportText({ sunday, rows, asOf: formatSeoulStamp(new Date()), note })}
      />
    </section>
  )
}
