import { Route } from 'react-router-dom'
import { AdminAttendancePage } from './AdminAttendancePage'
import { CountPage } from './CountPage'
import { DistrictPage } from './DistrictPage'
import { LeaderPage } from './LeaderPage'
import { PersonTrendPage } from './PersonTrendPage'
import { ReportPage } from './ReportPage'

// attendance 모듈 경로: /leader(구역 출석), /district(교구 제출 현황),
// /admin/attendance(주간 표·기간 표·연속 결석자), /attendance/person/:personId(개인별 추이),
// /count(타 선교부 숫자), /report(단위별 보고 단독 화면: 목회자·국 열람용). /admin 자체는 forms 모듈이 맡는다.
export function AttendanceRoutes() {
  return [
    <Route key="att-leader" path="/leader" element={<LeaderPage />} />,
    <Route key="att-district" path="/district" element={<DistrictPage />} />,
    <Route key="att-admin" path="/admin/attendance" element={<AdminAttendancePage />} />,
    <Route key="att-person" path="/attendance/person/:personId" element={<PersonTrendPage />} />,
    <Route key="att-count" path="/count" element={<CountPage />} />,
    <Route key="att-report" path="/report" element={<ReportPage />} />,
  ]
}
