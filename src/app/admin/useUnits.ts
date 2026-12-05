import { useEffect, useState } from 'react'
import { errorText, fetchUnits } from './api'
import type { OrgUnit } from './types'

/** 조직 전체 목록(공개 읽기)을 불러온다. 실패하면 error 를 돌려준다. */
export function useUnits(): { units: OrgUnit[] | null; error: string | null; reload: () => void } {
  const [units, setUnits] = useState<OrgUnit[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let alive = true
    fetchUnits()
      .then((rows) => {
        if (alive) {
          setUnits(rows)
          setError(null)
        }
      })
      .catch((e) => {
        if (alive) setError(errorText(e))
      })
    return () => {
      alive = false
    }
  }, [version])
  return { units, error, reload: () => setVersion((v) => v + 1) }
}
