import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { rpc } from '../../lib/supabase'
import { useSession } from '../../core/session'

interface ClaimResult {
  ok: boolean
  remaining?: number
}

export function ClaimPage() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const refresh = useSession((s) => s.refresh)
  const [savedToken] = useState(token)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // 토큰은 읽은 즉시 주소에서 지운다(방문 기록·화면 공유로 새지 않게).
  useEffect(() => {
    if (token) window.history.replaceState(null, '', `${window.location.pathname}#/claim`)
  }, [token])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const result = await rpc<ClaimResult>('claim_invite', { token: savedToken, pin })
      if (!result.ok) {
        setError(`PIN 이 맞지 않아요. 남은 기회 ${result.remaining ?? 0}번`)
        setPin('')
        return
      }
      await refresh()
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : '확인하지 못했어요')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="page">
      <div className="page-head">
        <h1>PIN 입력</h1>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="pin">관리자에게 따로 받은 4자리 PIN</label>
          <input
            id="pin"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{4}"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            autoFocus
          />
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-block" disabled={busy || pin.length !== 4}>
          {busy ? '확인 중…' : '들어가기'}
        </button>
      </form>
    </main>
  )
}
