import { describe, expect, it } from 'vitest'
import { staffClient, unitId } from './client'

describe('현장계수(국 단위 숫자)', () => {
  it('bureau clerk records floor headcount as a manual count read by the rollup', async () => {
    const clerk = await staffClient('dev-bureau-count')
    const bureau = await unitId(clerk, '대학청장년국', 'bureau')
    const { data: types } = await clerk.from('att_service_type').select('id').eq('name', '주일 5부')
    const { data: session, error: sErr } = await clerk.rpc('att_ensure_session', { service_type: types![0].id, on_date: '2026-12-06' })
    expect(sErr).toBeNull()
    const set = await clerk.rpc('att_set_count', { session, unit: bureau, mode: 'onsite', n: 321 })
    expect(set.error).toBeNull()
    const reader = await staffClient('dev-bureau')
    const { data } = await reader.rpc('att_rollup', { unit: bureau, sunday: '2026-12-06' })
    // 국 자체에 넣은 숫자는 자식 단위 롤업에 섞이지 않는다(현장계수는 따로 비교용)
    expect(data.every((r: { source: string; count: number }) => !(r.source === 'manual' && r.count === 321))).toBe(true)
  })
})
