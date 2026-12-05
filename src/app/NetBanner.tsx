import { useEffect, useState } from 'react'

/** 통신이 끊기면 화면 위에 띠를 보인다. */
export function NetBanner() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  if (online) return null
  return (
    <div className="net-banner" role="status">
      통신이 끊겼어요. 다시 연결되면 자동으로 보냅니다.
    </div>
  )
}
