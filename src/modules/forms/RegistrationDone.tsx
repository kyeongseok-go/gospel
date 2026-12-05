import { Link } from 'react-router-dom'
import { buildEditUrl } from './links'
import { CopyButton } from './CopyButton'
import type { RegistrationStatus } from './types'

interface RegistrationDoneProps {
  eventTitle: string
  status: RegistrationStatus
  editToken: string
}

/** 신청 완료 화면. 수정 링크는 이 화면에서만 처음 보이므로 복사 버튼을 크게 둔다. */
export function RegistrationDone({ eventTitle, status, editToken }: RegistrationDoneProps) {
  const editUrl = buildEditUrl(window.location, editToken)
  return (
    <section className="card" aria-labelledby="reg-done-heading">
      <h2 id="reg-done-heading">신청 완료</h2>
      <p>
        <strong>{eventTitle}</strong> 신청이 접수됐어요.{' '}
        <span className={status === 'registered' ? 'badge badge-ok' : 'badge badge-warn'}>
          {status === 'registered' ? '신청 확정' : '대기 중'}
        </span>
      </p>
      {status === 'waitlist' && (
        <p className="muted">정원이 차서 대기로 접수됐어요. 자리가 나면 순서대로 자동으로 신청 처리돼요.</p>
      )}
      <div className="field">
        <span className="field-label" id="edit-link-label">
          수정 링크
        </span>
        <code className="edit-url" aria-labelledby="edit-link-label">
          {editUrl}
        </code>
        <div className="inline-actions">
          <CopyButton text={editUrl} label="수정 링크 복사" />
        </div>
      </div>
      <p className="muted">이 링크가 있어야 답을 고치거나 취소할 수 있어요. 메모해 두거나 복사해서 보관해 주세요.</p>
      <Link className="btn btn-block link-btn" to={`/r/${editToken}`}>
        수정하기
      </Link>
    </section>
  )
}
