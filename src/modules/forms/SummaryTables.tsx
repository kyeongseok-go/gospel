import { toDistrictRows, toOptionGroups } from './summary'
import type { EventSummary, Question } from './types'

interface SummaryTablesProps {
  summary: EventSummary
  questions: readonly Question[]
  optionsHeading?: string
}

/** 교구별 인원 표와 선택지별 인원 표. 현황판과 관리자 상세가 같이 쓴다. */
export function SummaryTables({ summary, questions, optionsHeading = '선택지별 인원' }: SummaryTablesProps) {
  const table = toDistrictRows(summary)
  const groups = toOptionGroups(summary.byOption, questions)
  return (
    <>
      <p>
        {summary.capacity !== null && <span>정원 {summary.capacity}명 · </span>}
        신청 <strong>{table.totalRegistered}</strong>명
        {table.totalWaitlist > 0 && <span> · 대기 {table.totalWaitlist}명</span>}
        {table.seatsLeft !== null && <span> · 남은 자리 {table.seatsLeft}명</span>}
      </p>
      <div className="table-wrap">
        <table className="data">
          <caption>교구별 신청 현황</caption>
          <thead>
            <tr>
              <th scope="col">교구</th>
              <th scope="col" className="num">
                신청
              </th>
              <th scope="col" className="num">
                대기
              </th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.districtId}>
                <th scope="row">{row.name}</th>
                <td className="num">{row.registered}</td>
                <td className="num">{row.waitlist}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">합계</th>
              <td className="num">{table.totalRegistered}</td>
              <td className="num">{table.totalWaitlist}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {groups.length > 0 && <h2 className="section-title">{optionsHeading}</h2>}
      {groups.map((group) => (
        <div className="table-wrap" key={group.questionId}>
          <table className="data">
            <caption>{group.label}</caption>
            <thead>
              <tr>
                <th scope="col">선택지</th>
                <th scope="col" className="num">
                  인원{group.rows.some((r) => r.capacity !== undefined) && '/정원'}
                </th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map((row) => (
                <tr key={row.option}>
                  <th scope="row">{row.option}</th>
                  <td className="num">
                    {row.capacity === undefined ? row.count : `${row.count}/${row.capacity}`}
                    {row.capacity !== undefined && row.count >= row.capacity && <span className="badge badge-warn full-badge">마감</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  )
}
