import { describe, expect, it } from 'vitest'
import { staffClient, unitId } from './client'

describe('예배 종류 설정', () => {
  it('bureau-level manager saves a service type; gospel admin cannot', async () => {
    const admin = await staffClient('dev-admin')
    const bureau = await unitId(admin, '대학청장년국', 'bureau')
    const denied = await admin.rpc('att_save_service_type', { st: { orgUnitId: bureau, name: '새벽예배', weekday: 3, allowedModes: ['onsite'] } })
    expect(denied.error?.message).toContain('권한')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const ok = await admin.rpc('att_save_service_type', { st: { orgUnitId: gospel, name: '가스펠 기도회', weekday: 3, allowedModes: ['onsite', 'online'] } })
    expect(ok.error).toBeNull()
    const bad = await admin.rpc('att_save_service_type', { st: { orgUnitId: gospel, name: '빈 모드', weekday: 3, allowedModes: [] } })
    expect(bad.error?.message).toContain('허용')
  })
})
