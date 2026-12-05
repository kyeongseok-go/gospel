import { Route } from 'react-router-dom'

// studio 모듈 경로: /studio?unit=…(템플릿 고르기), /studio/:template?…(미리보기 → PNG)
export function StudioRoutes() {
  return [<Route key="std-home" path="/studio" element={<p>준비 중</p>} />]
}
