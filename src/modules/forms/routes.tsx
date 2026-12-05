import { Route } from 'react-router-dom'
import { AdminHome } from './AdminHome'
import { EditPage } from './EditPage'
import { EventCreatePage } from './EventCreatePage'
import { EventDetailPage } from './EventDetailPage'
import { RegisterPage } from './RegisterPage'
import { SummaryPage } from './SummaryPage'
import './forms.css'

// forms 모듈 경로: /e/:eventId(신청), /r/:token(수정·취소), /s/:eventId(집계 전용), /admin(행사 목록), /admin/events…
export function FormsRoutes() {
  return [
    <Route key="frm-register" path="/e/:eventId" element={<RegisterPage />} />,
    <Route key="frm-edit" path="/r/:token" element={<EditPage />} />,
    <Route key="frm-summary" path="/s/:eventId" element={<SummaryPage />} />,
    <Route key="frm-admin" path="/admin" element={<AdminHome />} />,
    <Route key="frm-admin-new" path="/admin/events/new" element={<EventCreatePage />} />,
    <Route key="frm-admin-event" path="/admin/events/:eventId" element={<EventDetailPage />} />,
  ]
}
