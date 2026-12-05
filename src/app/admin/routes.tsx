import { Route } from 'react-router-dom'

// 코어 관리 경로: /admin/org, /admin/people, /admin/staff, /admin/audit, /admin/modules
export function AdminCoreRoutes() {
  return [<Route key="core-org" path="/admin/org" element={<p>준비 중</p>} />]
}
