import { Route } from 'react-router-dom'
import { PreviewPage } from './PreviewPage'
import { StudioHome } from './StudioHome'
import './studio.css'

// studio 모듈 경로: /studio?unit=…(템플릿 고르기), /studio/:template?…(미리보기 → PNG)
export function StudioRoutes() {
  return [
    <Route key="std-home" path="/studio" element={<StudioHome />} />,
    <Route key="std-preview" path="/studio/:template" element={<PreviewPage />} />,
  ]
}
