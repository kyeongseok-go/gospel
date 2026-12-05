import { describe, expect, it, vi } from 'vitest'
import { createOutbox, isRetryableMessage, type OutboxStorage } from './outbox'
import type { QueueItem } from './queue'

function memoryStorage(initial: string | null = null): OutboxStorage & { value: string | null } {
  const store = { value: initial } as OutboxStorage & { value: string | null }
  store.read = () => store.value
  store.write = (text) => {
    store.value = text
  }
  return store
}

const entry = (person: string, mode: 'onsite' | 'online' | null = 'onsite') => ({ session: 's1', person, mode })

describe('isRetryableMessage', () => {
  it('treats connection problems as retryable', () => {
    expect(isRetryableMessage('통신이 끊겼어요. 잠시 뒤 다시 시도해 주세요.')).toBe(true)
    expect(isRetryableMessage('서버에 연결하지 못했어요. 통신 상태를 확인해 주세요.')).toBe(true)
  })
  it('treats server refusals as final', () => {
    expect(isRetryableMessage('6주가 지난 기록은 고칠 수 없습니다')).toBe(false)
    expect(isRetryableMessage('권한이 없습니다')).toBe(false)
  })
})

describe('createOutbox', () => {
  it('sends and clears an item on success', async () => {
    const send = vi.fn().mockResolvedValue(undefined)
    const outbox = createOutbox({ storage: memoryStorage(), send, now: () => 1 })
    outbox.enqueue(entry('p1'))
    await outbox.flush()
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ person: 'p1', mode: 'onsite' }))
    expect(outbox.getSnapshot().items).toEqual([])
  })

  it('keeps the item and counts an attempt when the network fails, then retries', async () => {
    const send = vi
      .fn<(item: QueueItem) => Promise<void>>()
      .mockRejectedValueOnce(new Error('통신이 끊겼어요. 잠시 뒤 다시 시도해 주세요.'))
      .mockResolvedValue(undefined)
    let clock = 0
    const outbox = createOutbox({ storage: memoryStorage(), send, now: () => ++clock })
    outbox.enqueue(entry('p1'))
    await outbox.flush()
    expect(outbox.getSnapshot().items).toHaveLength(1)
    expect(outbox.getSnapshot().items[0].attempts).toBe(1)
    await outbox.flush()
    expect(outbox.getSnapshot().items).toEqual([])
  })

  it('persists every change and resumes from storage', async () => {
    const storage = memoryStorage()
    const send = vi.fn().mockRejectedValue(new Error('통신이 끊겼어요. 잠시 뒤 다시 시도해 주세요.'))
    const first = createOutbox({ storage, send, now: () => 1 })
    first.enqueue(entry('p1'))
    await first.flush()
    const second = createOutbox({ storage, send: vi.fn().mockResolvedValue(undefined), now: () => 2 })
    expect(second.getSnapshot().items).toHaveLength(1)
    await second.flush()
    expect(second.getSnapshot().items).toEqual([])
  })

  it('drops an item the server refuses and reports it', async () => {
    const send = vi.fn().mockRejectedValue(new Error('6주가 지난 기록은 고칠 수 없습니다'))
    const outbox = createOutbox({ storage: memoryStorage(), send, now: () => 1 })
    const rejected = vi.fn()
    outbox.onReject(rejected)
    outbox.enqueue(entry('p1'))
    await outbox.flush()
    expect(outbox.getSnapshot().items).toEqual([])
    expect(rejected).toHaveBeenCalledWith(expect.objectContaining({ person: 'p1' }), '6주가 지난 기록은 고칠 수 없습니다')
  })

  it('stops the pass after a network failure so later items wait', async () => {
    const send = vi.fn().mockRejectedValue(new Error('통신이 끊겼어요. 잠시 뒤 다시 시도해 주세요.'))
    let clock = 0
    const outbox = createOutbox({ storage: memoryStorage(), send, now: () => ++clock })
    outbox.enqueue(entry('p1'))
    outbox.enqueue(entry('p2'))
    await outbox.flush()
    expect(send).toHaveBeenCalledTimes(1)
    expect(outbox.getSnapshot().items).toHaveLength(2)
  })

  it('ends on the newest value when a person is tapped again while the first send is in flight', async () => {
    const sent: Array<string | null> = []
    const send = vi.fn(async (item: QueueItem) => {
      sent.push(item.mode)
      await Promise.resolve()
    })
    let clock = 0
    const outbox = createOutbox({ storage: memoryStorage(), send, now: () => ++clock })
    outbox.enqueue(entry('p1', 'onsite'))
    outbox.enqueue(entry('p1', null))
    await outbox.flush()
    expect(sent.at(-1)).toBeNull()
    expect(outbox.getSnapshot().items).toEqual([])
  })

  it('notifies subscribers and exposes a stable snapshot between changes', () => {
    const outbox = createOutbox({ storage: memoryStorage(), send: vi.fn(), now: () => 1 })
    const listener = vi.fn()
    const unsubscribe = outbox.subscribe(listener)
    const before = outbox.getSnapshot()
    expect(outbox.getSnapshot()).toBe(before)
    outbox.enqueue(entry('p1'))
    expect(listener).toHaveBeenCalled()
    expect(outbox.getSnapshot()).not.toBe(before)
    unsubscribe()
  })
})
