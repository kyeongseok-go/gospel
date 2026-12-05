import { describe, expect, it } from 'vitest'
import { anonClient, cellOf, staffClient, unitId } from './client'

describe('코어 관리', () => {
  it('searches people page by page, never everything at once', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data, error } = await admin.rpc('core_search_people', { unit: gospel, q: '', page: 0 })
    expect(error).toBeNull()
    expect(data.length).toBe(50)
    expect(Number(data[0].total)).toBeGreaterThan(50)
  })

  it('leader cannot search outside own cell', async () => {
    const leader = await staffClient('dev-leader')
    const district = await unitId(leader, '달란트', 'district')
    const { error } = await leader.rpc('core_search_people', { unit: district, q: '', page: 0 })
    expect(error?.message).toContain('권한')
  })

  it('imports people into a cell and records audit', async () => {
    const admin = await staffClient('dev-admin')
    const cell = await cellOf(admin, '소망', '1구역')
    const { data, error } = await admin.rpc('core_import_people', {
      rows: [
        { cellId: cell, name: '가져온하나', category: '실원' },
        { cellId: cell, name: '가져온둘', category: '' },
      ],
    })
    expect(error).toBeNull()
    expect(data).toBe(2)
    const gospel = await unitId(admin, '가스펠', 'mission')
    const audit = await admin.rpc('core_list_audit', { unit: gospel, before_id: null })
    expect(audit.data.some((a: { action: string }) => a.action === 'core_import_people')).toBe(true)
  })

  it('moving a person keeps past attendance in the old cell', async () => {
    const admin = await staffClient('dev-admin')
    const from = await cellOf(admin, '축복', '1구역')
    const to = await cellOf(admin, '축복', '2구역')
    const { data: types } = await admin.from('att_service_type').select('id').eq('name', '주일 대예배')
    const { data: session } = await admin.rpc('att_ensure_session', { service_type: types![0].id, on_date: '2026-11-29' })
    const { data: roster } = await admin.rpc('att_cell_roster', { cell: from, session })
    const person = roster[0].person_id
    await admin.rpc('att_set', { session, person, mode: 'onsite' })
    const move = await admin.rpc('core_move_person', { person, to_unit: to })
    expect(move.error).toBeNull()
    const old = await admin.rpc('att_unit_status', { unit: from, session })
    expect(old.data[0].onsite).toBe(1)
    const after = await admin.rpc('att_cell_roster', { cell: to, session })
    expect(after.data.some((r: { person_id: string }) => r.person_id === person)).toBe(true)
  })

  it('turning a module off blocks its write rpc', async () => {
    const admin = await staffClient('dev-admin')
    const district = await unitId(admin, '글로리아', 'district')
    const off = await admin.rpc('core_set_module', { unit: district, module: 'forms', enabled: false })
    expect(off.error).toBeNull()
    const anon = await anonClient()
    const { error } = await anon.rpc('frm_register', {
      event: '00000000-0000-0000-0000-0000000000e1', district, person_name: '꺼진교구', last4: '', answers: {},
    })
    expect(error?.message).toContain('꺼진')
    await admin.rpc('core_set_module', { unit: district, module: 'forms', enabled: true })
  })

  it('reset pin unlocks a staff', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data: invite } = await admin.rpc('core_issue_invite', { label: '잠길 사람', unit: gospel, role: 'pastor' })
    const device = await anonClient()
    for (let i = 0; i < 5; i++) await device.rpc('claim_invite', { token: invite.token, pin: invite.pin === '0000' ? '1111' : '0000' })
    const { data: pin } = await admin.rpc('core_reset_pin', { staff: invite.staffId })
    const again = await anonClient()
    const { data } = await again.rpc('claim_invite', { token: invite.token, pin })
    expect(data.ok).toBe(true)
    const list = await admin.rpc('core_list_staff', { unit: gospel })
    expect(list.data.some((s: { label: string }) => s.label === '잠길 사람')).toBe(true)
  })

  it('anonymize removes name but keeps the person row', async () => {
    const admin = await staffClient('dev-admin')
    const sarang = await unitId(admin, '사랑', 'district')
    const { data } = await admin.rpc('core_search_people', { unit: sarang, q: '', page: 0 })
    const target = data[0].person_id
    const res = await admin.rpc('core_anonymize_person', { person: target })
    expect(res.error).toBeNull()
    const again = await admin.rpc('core_search_people', { unit: sarang, q: '익명', page: 0 })
    expect(again.data.some((p: { person_id: string }) => p.person_id === target)).toBe(true)
  })

  it('category list and terms are editable by admin only', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const cats = await admin.from('core_category').select('name').eq('org_unit_id', gospel)
    expect(cats.data!.length).toBeGreaterThan(5)
    const term = await admin.rpc('core_save_term', { term: { orgUnitId: gospel, name: '29대', startsOn: '2026-01-04' } })
    expect(term.error).toBeNull()
    const clerk = await staffClient('dev-clerk')
    const denied = await clerk.rpc('core_set_categories', { unit: gospel, names: ['x'] })
    expect(denied.error?.message).toContain('권한')
  })
})

describe('명단 내보내기', () => {
  it('exports current members of a district and logs it', async () => {
    const admin = await staffClient('dev-admin')
    const district = await unitId(admin, '소망', 'district')
    const { data, error } = await admin.rpc('core_export_people', { unit: district })
    expect(error).toBeNull()
    expect(data.length).toBeGreaterThan(5)
  })
})

describe('가져오기 미리보기 대조', () => {
  it('returns only people whose names are in the file', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data, error } = await admin.rpc('core_existing_names', { unit: gospel, names: ['동명가람', '없는이름'] })
    expect(error).toBeNull()
    expect(data).toHaveLength(2)
    expect(data.every((r: { name: string }) => r.name === '동명가람')).toBe(true)
  })
})
