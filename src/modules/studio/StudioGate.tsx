import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../../core/session'

/** 직원 세션과 `?unit=` 주소가 있을 때만 단위 id 를 넘겨 자식을 그린다. */
export function StudioGate({ children }: { children: (unit: string) => ReactNode }) {
  const loaded = useSession((s) => s.loaded)
  const me = useSession((s) => s.me)
  const [params] = useSearchParams()
  const unit = params.get('unit')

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
  if (!unit) {
    return (
      <main className="page">
        <p role="alert" className="error">
          어느 조직의 화면인지 알 수 없어요. 홈에서 다시 들어와 주세요.
        </p>
        <Link className="btn" to="/">
          홈으로
        </Link>
      </main>
    )
  }
  return <>{children(unit)}</>
}
