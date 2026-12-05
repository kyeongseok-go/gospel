import { useState } from 'react'

interface CopyButtonProps {
  text: string
  label?: string
}

/** 클립보드에 복사. 막혀 있으면 안내 문구로 바꿔 직접 복사하게 한다. */
export function CopyButton({ text, label = '복사' }: CopyButtonProps) {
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
      <button type="button" className="btn" onClick={() => void copy()}>
        {label}
      </button>
      <span role="status" className="muted copy-status">
        {state === 'done' && '복사했어요'}
        {state === 'failed' && '복사하지 못했어요. 직접 선택해 복사해 주세요'}
      </span>
    </>
  )
}
