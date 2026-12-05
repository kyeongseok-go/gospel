import { Route } from 'react-router-dom'
import { AuditPage } from './AuditPage'
import { CoreHub } from './CoreHub'
import { ImportPage } from './ImportPage'
import { ModulesPage } from './ModulesPage'
import { OrgPage } from './OrgPage'
import { PeoplePage } from './PeoplePage'
import { StaffPage } from './StaffPage'

// 코어 관리 경로: /admin/core(허브), /admin/org, /admin/people, /admin/import, /admin/staff, /admin/audit, /admin/modules
export function AdminCoreRoutes() {
  return [
    <Route key="core-hub" path="/admin/core" element={<CoreHub />} />,
    <Route key="core-org" path="/admin/org" element={<OrgPage />} />,
    <Route key="core-people" path="/admin/people" element={<PeoplePage />} />,
    <Route key="core-import" path="/admin/import" element={<ImportPage />} />,
    <Route key="core-staff" path="/admin/staff" element={<StaffPage />} />,
    <Route key="core-audit" path="/admin/audit" element={<AuditPage />} />,
    <Route key="core-modules" path="/admin/modules" element={<ModulesPage />} />,
  ]
}
