// 출석 탭을 서버로 보내는 발신함. 화면은 먼저 바꾸고, 여기서 순서대로 보낸다.
// 통신 문제로 실패한 항목은 남겨 두고 다시 시도하고, 서버가 거절한 항목은 버리고 알린다.
import {
  EMPTY_QUEUE,
  parseQueue,
  queueReducer,
  serializeQueue,
  type NewQueueItem,
  type QueueItem,
  type QueueState,
} from './queue'

export const OUTBOX_STORAGE_KEY = 'gospel-att-queue'
export const RETRY_INTERVAL_MS = 5000

export interface OutboxStorage {
  read: () => string | null
  write: (text: string) => void
}

export interface OutboxOptions {
  storage: OutboxStorage
  send: (item: QueueItem) => Promise<void>
  now?: () => number
}

type Listener = () => void
type RejectListener = (item: QueueItem, message: string) => void

/** 연결이 없어서 실패한 것(다시 시도할 가치가 있는 것)인지 가린다. */
export function isRetryableMessage(message: string): boolean {
  return /통신이 끊겼|연결하지 못했|fetch|network|Failed to/i.test(message)
}

export function createOutbox({ storage, send, now = Date.now }: OutboxOptions) {
  let state: QueueState = parseQueue(storage.read())
  let flushing: Promise<void> | null = null
  let lastStamp = 0
  const listeners = new Set<Listener>()
  const rejectListeners = new Set<RejectListener>()

  function commit(next: QueueState): void {
    if (next === state) return
    state = next
    try {
      storage.write(serializeQueue(state))
    } catch {
      // 저장소가 막혀 있어도 메모리 큐는 계속 동작한다.
    }
    listeners.forEach((listener) => listener())
  }

  const stamp = (): number => {
    lastStamp = Math.max(now(), lastStamp + 1)
    return lastStamp
  }

  async function pass(): Promise<void> {
    for (;;) {
      const item = state.items[0]
      if (!item) return
      try {
        await send(item)
        commit(queueReducer(state, { type: 'settle', key: item.key, at: item.at }))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (isRetryableMessage(message)) {
          commit(queueReducer(state, { type: 'fail', key: item.key, at: item.at }))
          return
        }
        commit(queueReducer(state, { type: 'settle', key: item.key, at: item.at }))
        rejectListeners.forEach((listener) => listener(item, message))
      }
    }
  }

  /** 한 번에 한 줄기만 보낸다. 이미 보내는 중이면 그 줄기가 끝나길 기다린다. */
  function flush(): Promise<void> {
    if (!flushing) {
      flushing = pass().finally(() => {
        flushing = null
      })
    }
    return flushing
  }

  return {
    getSnapshot: (): QueueState => state,
    subscribe(listener: Listener): () => void {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    onReject(listener: RejectListener): () => void {
      rejectListeners.add(listener)
      return () => rejectListeners.delete(listener)
    },
    enqueue(entry: Omit<NewQueueItem, 'at'>): void {
      commit(queueReducer(state, { type: 'enqueue', item: { ...entry, at: stamp() } }))
      void flush()
    },
    flush,
    /** 'online' 이벤트와 5초 주기로 다시 보낸다. 반환값으로 멈춘다. */
    start(): () => void {
      const tick = () => {
        if (state.items.length > 0) void flush()
      }
      tick()
      window.addEventListener('online', tick)
      const timer = window.setInterval(tick, RETRY_INTERVAL_MS)
      return () => {
        window.removeEventListener('online', tick)
        window.clearInterval(timer)
      }
    },
    reset: (): void => commit(EMPTY_QUEUE),
  }
}

export type Outbox = ReturnType<typeof createOutbox>
