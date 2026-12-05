import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearStoredToken, loadStoredToken, saveStoredToken, storageKey } from './storage'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('신청 토큰 저장', () => {
  it('행사별 키로 저장하고 읽고 지운다', () => {
    expect(storageKey('e1')).toBe('gospel-reg-e1')
    saveStoredToken('e1', 'tok')
    expect(loadStoredToken('e1')).toBe('tok')
    expect(loadStoredToken('e2')).toBeNull()
    clearStoredToken('e1')
    expect(loadStoredToken('e1')).toBeNull()
  })

  it('저장소가 막혀 있어도 예외를 던지지 않는다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveStoredToken('e1', 'tok')).not.toThrow()
    expect(loadStoredToken('e1')).toBeNull()
  })
})
