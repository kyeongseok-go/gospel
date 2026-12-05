import type { ReactNode } from 'react'
import { useSession } from '../../core/session'

/** 직원 세션이 있을 때만 자식을 그린다. 없으면 개인 링크로 들어오라고 안내한다. */
export function AdminGate({ children }: { children: ReactNode }) {
  const loaded = useSession((s) => s.loaded)
  const me = useSession((s) => s.me)
  if (!loaded) {
    return (
      <main className="page">
        <p className="muted" role="status">
          불러오는 중…
        </p>
      </main>
    )
  }
  if (!me) {
    return (
      <main className="page">
        <p role="alert" className="error">
          운영진 개인 링크로 먼저 들어와 주세요. 이 기기에는 로그인 기록이 없어요.
        </p>
      </main>
    )
  }
  return <>{children}</>
}
