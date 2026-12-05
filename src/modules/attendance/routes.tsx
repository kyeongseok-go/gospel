import { Route } from 'react-router-dom'

// attendance 모듈 경로: /leader, /district, /admin(주간 표), /count(타 선교부 숫자)
export function AttendanceRoutes() {
  return [<Route key="att-leader" path="/leader" element={<p>준비 중</p>} />]
}
