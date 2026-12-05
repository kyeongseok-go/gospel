import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AdminGate } from './AdminGate'
import { EventEditor } from './EventEditor'
import { useCan } from './hooks'

function Body({ unitId }: { unitId: string }) {
  const navigate = useNavigate()
  const canManage = useCan('forms.manage', unitId)
  return (
    <main className="page">
      <div className="page-head">
        <h1>새 행사</h1>
        <Link to={`/admin?unit=${unitId}`}>목록으로</Link>
      </div>
      {canManage ? (
        <EventEditor unitId={unitId} onSaved={(id) => navigate(`/admin/events/${id}?unit=${unitId}`)} />
      ) : (
        <p role="alert" className="error">
          행사를 만들 권한이 없어요.
        </p>
      )}
    </main>
  )
}

/** /admin/events/new?unit= */
export function EventCreatePage() {
  const [params] = useSearchParams()
  const unitId = params.get('unit')
  return (
    <AdminGate>
      {unitId ? (
        <Body unitId={unitId} />
      ) : (
        <main className="page">
          <p role="alert" className="error">
            어느 조직의 행사인지 알 수 없어요. 관리자 홈에서 다시 들어와 주세요.
          </p>
        </main>
      )}
    </AdminGate>
  )
}
