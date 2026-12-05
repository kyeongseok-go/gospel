import { Link } from 'react-router-dom'
import { useSession } from '../core/session'

const ROLE_HOME: Record<string, { to: string; label: string }> = {
  leader: { to: '/leader', label: '구역 출석 체크' },
  clerk: { to: '/district', label: '교구 제출 현황' },
  admin: { to: '/admin', label: '관리자 화면' },
  pastor: { to: '/report', label: '출석 보고서 보기' },
  mission_clerk: { to: '/count', label: '예배 인원 제출' },
}

export function Home() {
  const me = useSession((s) => s.me)
  if (!me) {
    return (
      <main className="page">
        <div className="page-head">
          <h1>GOSPEL</h1>
        </div>
        <p className="muted">행사 신청은 단톡방에 올라온 신청 링크로 들어와 주세요.</p>
        <p className="muted">구역장·서기·관리자는 받은 개인 링크로 한 번 들어오면 이 기기에서 계속 쓸 수 있어요.</p>
      </main>
    )
  }
  return (
    <main className="page">
      <div className="page-head">
        <h1>{me.label}</h1>
      </div>
      <ul className="home-links" aria-label="내 화면">
        {me.roles.map((r) => {
          const target = ROLE_HOME[r.role]
          return (
            <li key={`${r.role}-${r.unitId}`}>
              <Link className="btn btn-primary btn-block home-link" to={`${target.to}?unit=${r.unitId}`}>
                {target.label} · {r.unitName}
              </Link>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
