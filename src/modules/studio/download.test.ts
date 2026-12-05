import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadBlob, downloadUrl } from './download'

afterEach(() => vi.restoreAllMocks())

describe('downloadUrl', () => {
  it('clicks a temporary link with the file name and removes it', () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadUrl('data:image/png;base64,AA', 'a.png')
    expect(click).toHaveBeenCalledOnce()
    expect(document.querySelector('a[download]')).toBeNull()
  })
})

describe('downloadBlob', () => {
  it('hands the blob over through an object URL and frees it afterwards', () => {
    vi.useFakeTimers()
    const create = vi.fn(() => 'blob:x')
    const revoke = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadBlob(new Blob(['a']), 'a.csv')
    expect(click).toHaveBeenCalledOnce()
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledWith('blob:x')
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })
})
