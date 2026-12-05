import { useEffect, useState } from 'react'
import { useSession } from '../../core/session'
import { fetchServiceTypes } from './api'
import { AbsentTab } from './AbsentTab'
import { Gate } from './Gate'
import { MatrixTab } from './MatrixTab'
import { RollupTab } from './RollupTab'
import { ServiceTypesTab } from './ServiceTypesTab'
import type { ServiceType } from './types'
import { useCanAdjust } from './useCanAdjust'
import { WeeklyTab } from './WeeklyTab'
import './attendance.css'

type TabId = 'weekly' | 'rollup' | 'matrix' | 'absent' | 'types'

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: 'weekly', label: '주간 표' },
  { id: 'rollup', label: '단위별 보고' },
  { id: 'matrix', label: '월간·기간 표' },
  { id: 'absent', label: '연속 결석자' },
  { id: 'types', label: '예배 종류' },
]

export function AdminAttendancePage() {
  return <Gate title="출석 보고">{(unit) => <AdminBody unit={unit} />}</Gate>
}

function AdminBody({ unit }: { unit: string }) {
  const me = useSession((s) => s.me)
  const [tab, setTab] = useState<TabId>('weekly')
  const [types, setTypes] = useState<ServiceType[] | null>(null)
  const [typesError, setTypesError] = useState<string | null>(null)
  const [typesKey, setTypesKey] = useState(0)
  const canAdjust = useCanAdjust()
  const unitName = me?.roles.find((r) => r.unitId === unit)?.unitName ?? '전체'

  // 예배 종류는 (b)(c) 탭에서만 쓰지만 한 번만 불러 두 탭이 나눠 쓴다.
  useEffect(() => {
    let alive = true
    fetchServiceTypes()
      .then((list) => alive && setTypes(list))
      .catch((e: unknown) => alive && setTypesError(e instanceof Error ? e.message : '알 수 없는 오류가 났어요.'))
    return () => {
      alive = false
    }
  }, [typesKey])

  return (
    <main className="page">
      <div className="page-head">
        <h1>{unitName} 출석 보고</h1>
      </div>
      <div className="att-tabs" role="tablist" aria-label="보고 종류">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`att-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`att-panel-${t.id}`}
            className={`btn att-chip${tab === t.id ? ' att-chip-on' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`att-panel-${tab}`} aria-labelledby={`att-tab-${tab}`}>
        {tab === 'weekly' && <WeeklyTab unit={unit} />}
        {tab === 'rollup' && <RollupTab unit={unit} unitName={unitName} canAdjust={canAdjust} />}
        {(tab === 'matrix' || tab === 'absent') && typesError && (
          <p className="error" role="alert">
            {typesError}
          </p>
        )}
        {(tab === 'matrix' || tab === 'absent') && !types && !typesError && (
          <p className="muted" role="status">
            예배 목록을 불러오는 중…
          </p>
        )}
        {(tab === 'matrix' || tab === 'absent') && types && types.length === 0 && <p className="muted">등록된 예배가 없어요.</p>}
        {tab === 'matrix' && types && types.length > 0 && <MatrixTab key={unit} unit={unit} types={types} />}
        {tab === 'absent' && types && types.length > 0 && <AbsentTab unit={unit} types={types} />}
        {tab === 'types' && <ServiceTypesTab unit={unit} onSaved={() => setTypesKey((n) => n + 1)} />}
      </div>
    </main>
  )
}
