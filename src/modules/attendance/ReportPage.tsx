import { useSession } from '../../core/session'
import { Gate } from './Gate'
import { RollupTab } from './RollupTab'
import { useCanAdjust } from './useCanAdjust'
import './attendance.css'

/** /report?unit=<id> : 목회자·국 열람용 "단위별 보고" 단독 화면 */
export function ReportPage() {
  return <Gate title="단위별 출석 보고">{(unit) => <ReportBody unit={unit} />}</Gate>
}

function ReportBody({ unit }: { unit: string }) {
  const me = useSession((s) => s.me)
  const canAdjust = useCanAdjust()
  const unitName = me?.roles.find((r) => r.unitId === unit)?.unitName ?? '단위별'
  return (
    <main className="page">
      <div className="page-head">
        <h1>{unitName === '단위별' ? '단위별 출석 보고' : `${unitName} 단위별 출석 보고`}</h1>
      </div>
      <RollupTab unit={unit} unitName={unitName} canAdjust={canAdjust} />
    </main>
  )
}
