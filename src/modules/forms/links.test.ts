import { describe, expect, it } from 'vitest'
import { buildAdminUrl, buildEditUrl, buildEventLinks } from './links'

const loc = { origin: 'https://example.github.io', pathname: '/gospel/' }

describe('buildEventLinks', () => {
  it('현재 주소를 바탕으로 신청·현황판 해시 링크를 만든다', () => {
    expect(buildEventLinks(loc, 'e1')).toEqual({
      register: 'https://example.github.io/gospel/#/e/e1',
      summary: 'https://example.github.io/gospel/#/s/e1',
    })
  })

  it('루트에 올려도 같은 모양이다', () => {
    expect(buildEventLinks({ origin: 'http://localhost:5173', pathname: '/' }, 'x').register).toBe(
      'http://localhost:5173/#/e/x',
    )
  })
})

describe('buildEditUrl', () => {
  it('수정 링크를 만든다', () => {
    expect(buildEditUrl(loc, 'tok')).toBe('https://example.github.io/gospel/#/r/tok')
  })
})

describe('buildAdminUrl', () => {
  it('운영진용 행사 관리 링크는 unit 쿼리를 해시 안에 싣는다', () => {
    expect(buildAdminUrl(loc, 'e1', 'u1')).toBe('https://example.github.io/gospel/#/admin/events/e1?unit=u1')
  })
})
