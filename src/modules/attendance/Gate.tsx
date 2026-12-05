import type { ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../../core/session'

interface GateProps {
  title: string
  children: (unit: string) => ReactNode
}

/** 로그인 여부와 `?unit=` 주소를 확인하고, 통과하면 단위 id 를 넘긴다. */
export function Gate({ title, children }: GateProps) {
  const me = useSession((s) => s.me)
  const loaded = useSession((s) => s.loaded)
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
        <div className="page-head">
          <h1>{title}</h1>
        </div>
        <p className="muted">개인 링크로 들어와 주세요. 받은 링크를 한 번 열면 이 기기에서 계속 쓸 수 있어요.</p>
      </main>
    )
  }
  if (!unit) {
    return (
      <main className="page">
        <div className="page-head">
          <h1>{title}</h1>
        </div>
        <p className="error" role="alert">
          어느 단위인지 알 수 없어요. 홈에서 다시 들어와 주세요.
        </p>
        <Link className="btn" to="/">
          홈으로
        </Link>
      </main>
    )
  }
  return <>{children(unit)}</>
}
