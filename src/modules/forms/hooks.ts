import { useEffect, useRef, useState } from 'react'
import { can, type Action } from '../../core/can'
import { toActor, useSession } from '../../core/session'
import { fetchOrgParents } from './api'

/**
 * 주기적으로 작업을 다시 돌린다. 처음에 한 번 바로 돌리고, 이전 호출이 안 끝났거나
 * 탭이 숨겨져 있으면 건너뛴다. task 는 스스로 오류를 처리해야 한다.
 */
export function usePolling(task: () => Promise<void>, intervalMs: number): void {
  const latest = useRef(task)
  useEffect(() => {
    latest.current = task
  })
  useEffect(() => {
    let busy = false
    const run = async () => {
      if (busy) return
      busy = true
      try {
        await latest.current()
      } finally {
        busy = false
      }
    }
    void run()
    const timer = setInterval(() => {
      if (!document.hidden) void run()
    }, intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])
}

/** 현재 로그인한 직원이 이 조직 단위에서 action 을 할 수 있는가(버튼 숨김용. 실제 차단은 DB). */
export function useCan(action: Action, unitId: string | null): boolean {
  const me = useSession((s) => s.me)
  const [parents, setParents] = useState<Record<string, string | null>>({})
  useEffect(() => {
    let alive = true
    fetchOrgParents()
      .then((map) => {
        if (alive) setParents(map)
      })
      .catch(() => {
        // 못 받으면 같은 단위에 직접 부여된 권한만 인정한다.
      })
    return () => {
      alive = false
    }
  }, [])
  if (!unitId) return false
  return can(toActor(me), action, unitId, (id) => parents[id] ?? null)
}
