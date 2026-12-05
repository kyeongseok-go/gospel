import { useState } from 'react'

/** 클립보드에 복사. 막혀 있으면 안내 문구로 바꿔 직접 복사하게 한다. */
export function CopyButton({ text, label, doneLabel = '복사했어요' }: { text: string; label: string; doneLabel?: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState('done')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 2500)
  }
  return (
    <>
      <button type="button" className="btn btn-sm" onClick={() => void copy()}>
        {label}
      </button>
      {state === 'done' && <span role="status" className="admin-ok">{doneLabel}</span>}
      {state === 'failed' && <span role="status" className="error">복사가 막혀 있어요. 직접 선택해서 복사해 주세요.</span>}
    </>
  )
}

interface Props {
  title: string
  link?: string
  pin: string
  onClose: () => void
}

/** 링크·PIN 을 한 번만 보여 주는 카드. 닫으면 다시 볼 수 없다. */
export function SecretCard({ title, link, pin, onClose }: Props) {
  return (
    <section className="card admin-secret" aria-label={title}>
      <h2 className="admin-section" style={{ marginTop: 0 }}>
        {title}
      </h2>
      <p className="error">이 화면을 닫으면 다시 볼 수 없어요. 지금 복사해 두세요.</p>
      {link && (
        <div className="field">
          <label htmlFor="secret-link">개인 링크</label>
          <input id="secret-link" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          <div className="admin-actions">
            <CopyButton text={link} label="링크 복사" />
          </div>
        </div>
      )}
      <div className="field">
        <span id="secret-pin-label" style={{ fontWeight: 600 }}>
          PIN (4자리)
        </span>
        <code className="admin-pin" aria-labelledby="secret-pin-label">
          {pin}
        </code>
        <div className="admin-actions">
          <CopyButton text={pin} label="PIN 복사" />
        </div>
      </div>
      <p className="muted">링크와 PIN 은 서로 다른 메시지로 보내세요. 한 메시지에 같이 보내면 그 메시지를 본 사람이 누구든 들어올 수 있어요.</p>
      <button type="button" className="btn" onClick={onClose}>
        닫기
      </button>
    </section>
  )
}
