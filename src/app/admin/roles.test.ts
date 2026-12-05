import { describe, expect, it } from 'vitest'
import { actionLabel, inviteLink, payloadText, roleLabel, ROLES } from './roles'

describe('roles', () => {
  it('labels every role in Korean and passes unknown through', () => {
    expect(ROLES).toHaveLength(5)
    expect(roleLabel('admin')).toBe('관리자')
    expect(roleLabel('x')).toBe('x')
  })
})

describe('inviteLink', () => {
  it('uses the hash route of the current page', () => {
    expect(inviteLink('https://a.example', '/gospel/', 'tok')).toBe('https://a.example/gospel/#/i/tok')
  })
})

describe('actionLabel / payloadText', () => {
  it('translates known actions', () => {
    expect(actionLabel('issue_invite')).toBe('링크 발급')
    expect(actionLabel('weird')).toBe('weird')
  })
  it('stringifies and truncates payloads', () => {
    expect(payloadText({ a: 1 })).toBe('{"a":1}')
    expect(payloadText(null)).toBe('')
    expect(payloadText('x'.repeat(200), 10)).toBe('xxxxxxxxxx…')
  })
})
