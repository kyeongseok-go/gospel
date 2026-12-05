import { useEffect } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { useSession } from '../core/session'
import { ClaimPage } from './auth/ClaimPage'
import { Home } from './Home'
import { NetBanner } from './NetBanner'
import { AttendanceRoutes } from '../modules/attendance/routes'
import { FormsRoutes } from '../modules/forms/routes'
import { StudioRoutes } from '../modules/studio/routes'
import { AdminCoreRoutes } from './admin/routes'
import { PlaceholderRoutes } from '../modules/placeholders'

export function App() {
  const refresh = useSession((s) => s.refresh)
  useEffect(() => {
    void refresh()
  }, [refresh])
  return (
    <HashRouter>
      <NetBanner />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/i/:token" element={<ClaimPage />} />
        <Route path="/claim" element={<ClaimPage />} />
        {AttendanceRoutes()}
        {FormsRoutes()}
        {StudioRoutes()}
        {AdminCoreRoutes()}
        {PlaceholderRoutes()}
      </Routes>
    </HashRouter>
  )
}
