import { Link } from 'react-router-dom'
import { AdminPage } from './AdminPage'

const SCREENS = [
  { path: 'org', title: '조직', hint: '조직 트리, 임기, 구분 목록' },
  { path: 'people', title: '명단', hint: '검색, 구역 이동, 상태 변경, 내보내기' },
  { path: 'import', title: '명단 가져오기', hint: '엑셀·CSV 파일에서 한꺼번에 추가' },
  { path: 'staff', title: '리더 링크', hint: '개인 링크 만들기·끊기, PIN 재발급' },
  { path: 'audit', title: '변경 기록', hint: '누가 무엇을 고쳤는지' },
  { path: 'modules', title: '모듈 켜기·끄기', hint: '조직별로 기능을 켜고 끄기' },
] as const

/** /admin/core?unit=<id> — 코어 관리 허브. */
export function CoreHub() {
  return (
    <AdminPage title="코어 관리" need="roster.read">
      {({ unitId, canManage }) => (
        <>
          {!canManage && <p className="muted">이 계정은 명단만 볼 수 있어요.</p>}
          <ul className="admin-hub" aria-label="코어 관리 화면">
            {SCREENS.filter((s) => canManage || s.path === 'people').map((s) => (
              <li key={s.path}>
                <Link className="card" to={`/admin/${s.path}?unit=${unitId}`}>
                  <strong>{s.title}</strong>
                  <span className="muted">{s.hint}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminPage>
  )
}
