import { Route } from 'react-router-dom'

// forms 모듈 경로: /e/:eventId(신청), /r/:token(수정·취소), /s/:eventId(집계 전용), /admin/events…
export function FormsRoutes() {
  return [<Route key="frm-register" path="/e/:eventId" element={<p>준비 중</p>} />]
}
