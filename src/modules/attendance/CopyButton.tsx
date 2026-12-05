import { useEffect, useRef, useState } from 'react'
import './attendance.css'

interface Props {
  label: string
  /** 누르는 순간의 글을 만든다(기준 시각이 그때여야 해서 함수로 받는다). */
  getText: () => string
  disabled?: boolean
}

type CopyState = 'idle' | 'copied' | 'manual'

/** 클립보드에 복사. 못 하면 글을 펼쳐 보여 직접 복사하게 한다. */
export function CopyButton({ label, getText, disabled }: Props) {
  const [state, setState] = useState<CopyState>('idle')
  const [text, setText] = useState('')
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (state === 'manual') area.current?.select()
  }, [state])

  async function copy() {
    const value = getText()
    setText(value)
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      setState('manual')
    }
  }

  return (
    <div className="att-copy">
      <button type="button" className="btn" onClick={() => void copy()} disabled={disabled}>
        {label}
      </button>
      {state === 'copied' && <p className="muted" role="status">복사했어요. 단톡방에 붙여 넣어 주세요.</p>}
      {state === 'manual' && (
        <>
          <p className="error" role="alert">
            자동으로 복사하지 못했어요. 아래 글을 선택해서 직접 복사해 주세요.
          </p>
          <textarea ref={area} readOnly rows={8} value={text} aria-label="복사할 글" onFocus={(e) => e.currentTarget.select()} />
        </>
      )}
    </div>
  )
}
