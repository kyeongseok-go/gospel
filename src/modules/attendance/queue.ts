// 출석 전송 재시도 큐(순수 reducer). 사람 한 명당 항목은 하나만 두고, 나중에 누른 값이 이긴다.
import type { Mode } from './types'

export interface QueueItem {
  key: string
  session: string
  person: string
  mode: Mode | null
  /** 넣은 순서를 가리는 단조 증가 표식. 같은 사람이 다시 눌리면 값이 커진다. */
  at: number
  attempts: number
}

export interface QueueState {
  items: readonly QueueItem[]
}

export interface NewQueueItem {
  session: string
  person: string
  mode: Mode | null
  at: number
}

export type QueueAction =
  | { type: 'enqueue'; item: NewQueueItem }
  | { type: 'settle'; key: string; at: number }
  | { type: 'fail'; key: string; at: number }

export const EMPTY_QUEUE: QueueState = { items: [] }

export const itemKey = (session: string, person: string): string => `${session}:${person}`

export function queueReducer(state: QueueState, action: QueueAction): QueueState {
  switch (action.type) {
    case 'enqueue': {
      const key = itemKey(action.item.session, action.item.person)
      const next: QueueItem = { ...action.item, key, attempts: 0 }
      const exists = state.items.some((i) => i.key === key)
      const items = exists ? state.items.map((i) => (i.key === key ? next : i)) : [...state.items, next]
      return { items }
    }
    case 'settle': {
      const items = state.items.filter((i) => !(i.key === action.key && i.at === action.at))
      return items.length === state.items.length ? state : { items }
    }
    case 'fail': {
      const hit = state.items.some((i) => i.key === action.key && i.at === action.at)
      if (!hit) return state
      return {
        items: state.items.map((i) =>
          i.key === action.key && i.at === action.at ? { ...i, attempts: i.attempts + 1 } : i,
        ),
      }
    }
  }
}

/** 한 번이라도 보내지 못해 기다리는 건수. 막 누른 항목(첫 전송 중)은 세지 않는다. */
export const waitingCount = (state: QueueState): number => state.items.filter((i) => i.attempts > 0).length

export const serializeQueue = (state: QueueState): string => JSON.stringify({ items: state.items })

function isMode(value: unknown): value is Mode | null {
  return value === null || value === 'onsite' || value === 'online'
}

function toItem(raw: unknown): QueueItem | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const { session, person, mode, at, attempts } = r
  if (typeof session !== 'string' || typeof person !== 'string') return null
  if (!isMode(mode) || typeof at !== 'number' || typeof attempts !== 'number') return null
  return { key: itemKey(session, person), session, person, mode, at, attempts }
}

/** localStorage 에서 읽은 글자를 큐로. 깨진 값은 비어 있는 큐로 취급한다. */
export function parseQueue(text: string | null): QueueState {
  if (!text) return EMPTY_QUEUE
  try {
    const parsed: unknown = JSON.parse(text)
    const list = typeof parsed === 'object' && parsed !== null ? (parsed as { items?: unknown }).items : undefined
    if (!Array.isArray(list)) return EMPTY_QUEUE
    const items = list.map(toItem).filter((i): i is QueueItem => i !== null)
    return items.length > 0 ? { items } : EMPTY_QUEUE
  } catch {
    return EMPTY_QUEUE
  }
}
