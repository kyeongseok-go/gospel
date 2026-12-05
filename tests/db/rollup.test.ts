import { describe, expect, it } from 'vitest'
import { cellOf, staffClient, unitId } from './client'

describe('합계 한 곳(att_count_v)', () => {
  it('bureau report mixes derived gospel counts, manual mission counts and adjustments', async () => {
    const leader = await staffClient('dev-leader')
    const cell = await cellOf(leader, '달란트', '1구역')
    const { data: types } = await leader.from('att_service_type').select('id').eq('name', '주일 5부')
    const { data: session } = await leader.rpc('att_ensure_session', { service_type: types![0].id, on_date: '2026-12-06' })
    const { data: roster } = await leader.rpc('att_cell_roster', { cell, session })
    await leader.rpc('att_set', { session, person: roster[0].person_id, mode: 'onsite' })
    await leader.rpc('att_set', { session, person: roster[1].person_id, mode: 'online' })

    const mission = await staffClient('dev-mission')
    const pneuma = await unitId(mission, '프뉴마', 'mission')
    await mission.rpc('att_set_count', { session, unit: pneuma, mode: 'onsite', n: 40 })

    const admin = await staffClient('dev-admin')
    const talent = await unitId(admin, '달란트', 'district')
    const adj = await admin.rpc('att_save_adjustment', { unit: talent, service_type: types![0].id, mode: 'onsite', delta: 2, reason: '찬양팀 별도 집계' })
    expect(adj.error).toBeNull()

    const bureauReader = await staffClient('dev-bureau')
    const bureau = await unitId(bureauReader, '대학청장년국', 'bureau')
    const { data, error } = await bureauReader.rpc('att_rollup', { unit: bureau, sunday: '2026-12-06' })
    expect(error).toBeNull()
    const pick = (name: string, mode: string, source: string) =>
      data.filter((r: { child_name: string; mode: string; source: string; service_name: string }) =>
        r.child_name === name && r.mode === mode && r.source === source && r.service_name === '주일 5부')
        .reduce((n: number, r: { count: number }) => n + r.count, 0)
    expect(pick('가스펠', 'onsite', 'derived')).toBeGreaterThanOrEqual(1)
    expect(pick('가스펠', 'online', 'derived')).toBeGreaterThanOrEqual(1)
    expect(pick('가스펠', 'onsite', 'adjust')).toBe(2)
    expect(pick('프뉴마', 'onsite', 'manual')).toBe(40)

    const denied = await leader.rpc('att_rollup', { unit: bureau, sunday: '2026-12-06' })
    expect(denied.error?.message).toContain('권한')
  })
})
