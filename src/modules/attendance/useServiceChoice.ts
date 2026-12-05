// 예배 종류 + 날짜 선택 상태와, 그 회차의 session id 확보. 출석 화면 3곳이 함께 쓴다.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { isEditable, seoulToday } from '../../core/week'
import { ensureAttendanceSession, fetchServiceTypes } from './api'
import { defaultServiceDate, isIsoDate, serviceDateOptions } from './services'
import type { ServiceType } from './types'

export interface InitialChoice {
  serviceId: string | null
  date: string | null
}

interface Resolved {
  key: string
  id: string
}

const message = (e: unknown): string => (e instanceof Error ? e.message : '알 수 없는 오류가 났어요.')

export function useServiceChoice(initial: InitialChoice) {
  const today = useMemo(() => seoulToday(), [])
  const extraDate = isIsoDate(initial.date) ? initial.date : null
  const [types, setTypes] = useState<ServiceType[] | null>(null)
  const [typeId, setTypeId] = useState<string | null>(null)
  const [date, setDate] = useState<string | null>(null)
  const [resolved, setResolved] = useState<Resolved | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { serviceId } = initial

  useEffect(() => {
    let alive = true
    fetchServiceTypes()
      .then((list) => {
        if (!alive) return
        setTypes(list)
        const first = list.find((t) => t.id === serviceId) ?? list[0]
        if (!first) return
        setTypeId(first.id)
        setDate(extraDate ?? defaultServiceDate(today, first.weekday))
      })
      .catch((e: unknown) => alive && setError(message(e)))
    return () => {
      alive = false
    }
  }, [serviceId, extraDate, today])

  useEffect(() => {
    if (!typeId || !date) return
    let alive = true
    ensureAttendanceSession(typeId, date)
      .then((id) => alive && setResolved({ key: `${typeId}|${date}`, id }))
      .catch((e: unknown) => alive && setError(message(e)))
    return () => {
      alive = false
    }
  }, [typeId, date])

  const type = types?.find((t) => t.id === typeId) ?? null
  const selectType = useCallback(
    (id: string) => {
      const next = types?.find((t) => t.id === id)
      if (!next) return
      setError(null)
      setTypeId(next.id)
      setDate(defaultServiceDate(today, next.weekday))
    },
    [types, today],
  )
  const selectDate = useCallback((value: string) => {
    setError(null)
    setDate(value)
  }, [])

  return {
    today,
    types,
    type,
    date,
    dateOptions: type ? serviceDateOptions(today, type.weekday, extraDate) : [],
    sessionId: resolved && resolved.key === `${typeId}|${date}` ? resolved.id : null,
    readOnly: date ? !isEditable(date, today) : true,
    error,
    selectType,
    selectDate,
  }
}

export type ServiceChoice = ReturnType<typeof useServiceChoice>
