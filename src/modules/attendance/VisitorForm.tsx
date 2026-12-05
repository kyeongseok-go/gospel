import { useState, type FormEvent } from 'react'
import './attendance.css'

const NAME_MAX = 40

interface Props {
  /** 이름을 받아 서버에 추가하고, 명단을 새로 불러온 뒤 끝난다. 실패하면 던진다. */
  onAdd: (name: string) => Promise<void>
}

/** 명단 아래 [새가족·방문자 추가]. 이름만 받는다(연락처는 받지 않는다). */
export function VisitorForm({ onAdd }: Props) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null)
  const trimmed = name.trim()

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!trimmed || busy) return
    setBusy(true)
    setMessage(null)
    try {
      await onAdd(trimmed)
      setName('')
      setMessage({ text: `${trimmed}님을 새가족으로 추가했어요.`, isError: false })
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : '추가하지 못했어요.', isError: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="att-visitor" onSubmit={(e) => void submit(e)}>
      <div className="field">
        <label htmlFor="att-visitor-name">새가족·방문자 이름</label>
        <div className="att-visitor-row">
          <input
            id="att-visitor-name"
            type="text"
            maxLength={NAME_MAX}
            autoComplete="off"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="btn" disabled={!trimmed || busy} aria-busy={busy}>
            새가족·방문자 추가
          </button>
        </div>
      </div>
      {message && (
        <p className={message.isError ? 'error' : 'muted'} role={message.isError ? 'alert' : 'status'}>
          {message.text}
        </p>
      )}
    </form>
  )
}
