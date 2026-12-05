import { Route } from 'react-router-dom'
import { MODULES } from './registry'

// 자리만 둔 모듈의 빈 경로. 기능은 만들지 않는다(HANDOFF 결정 7).
function Placeholder({ title }: { title: string }) {
  return (
    <main className="page">
      <div className="page-head">
        <h1>{title}</h1>
      </div>
      <p className="muted">아직 준비하지 않은 모듈이에요.</p>
    </main>
  )
}

export function PlaceholderRoutes() {
  return MODULES.filter((m) => m.status === 'placeholder').map((m) => (
    <Route key={`ph-${m.id}`} path={`/m/${m.id}`} element={<Placeholder title={m.title} />} />
  ))
}
