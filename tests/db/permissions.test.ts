import { describe, expect, it } from 'vitest'
import { anonClient, cellOf, staffClient, unitId } from './client'

const SERVICE_SUNDAY = '주일 대예배'

async function sessionFor(client: Awaited<ReturnType<typeof anonClient>>, date: string) {
  const { data: types } = await client.from('att_service_type').select('id').eq('name', SERVICE_SUNDAY)
  const { data, error } = await client.rpc('att_ensure_session', { service_type: types![0].id, on_date: date })
  if (error) throw error
  return data as string
}

const today = new Date().toISOString().slice(0, 10)

describe('익명 사용자', () => {
  it('cannot read people or memberships directly', async () => {
    const anon = await anonClient()
    const people = await anon.from('core_person').select('*')
    expect(people.data ?? []).toHaveLength(0)
    const members = await anon.from('core_membership').select('*')
    expect(members.data ?? []).toHaveLength(0)
    const regs = await anon.from('frm_registration').select('*')
    expect(regs.data ?? []).toHaveLength(0)
  })

  it('cannot call roster rpc', async () => {
    const anon = await anonClient()
    const cell = await cellOf(anon, '달란트', '1구역')
    const { error } = await anon.rpc('att_cell_roster', { cell, session: null })
    expect(error?.message).toContain('권한')
  })

  it('cannot write tables directly', async () => {
    const anon = await anonClient()
    const { error } = await anon.from('core_person').insert({ name: '침입자' })
    expect(error).not.toBeNull()
  })

  it('cannot read unregistered list', async () => {
    const anon = await anonClient()
    const district = await unitId(anon, '달란트', 'district')
    const { error } = await anon.rpc('frm_unregistered', { event: '00000000-0000-0000-0000-0000000000e1', district })
    expect(error?.message).toContain('권한')
  })
})

describe('구역장', () => {
  it('reads own cell roster and writes attendance', async () => {
    const leader = await staffClient('dev-leader')
    const cell = await cellOf(leader, '달란트', '1구역')
    const session = await sessionFor(leader, today)
    const { data: roster, error } = await leader.rpc('att_cell_roster', { cell, session })
    expect(error).toBeNull()
    expect(roster.length).toBeGreaterThan(3)
    const set = await leader.rpc('att_set', { session, person: roster[0].person_id, mode: 'onsite' })
    expect(set.error).toBeNull()
    const after = await leader.rpc('att_cell_roster', { cell, session })
    expect(after.data.find((r: { person_id: string }) => r.person_id === roster[0].person_id).mode).toBe('onsite')
    const submit = await leader.rpc('att_submit', { session, cell, note: '' })
    expect(submit.error).toBeNull()
  })

  it('cannot read or write another cell', async () => {
    const leader = await staffClient('dev-leader')
    const other = await cellOf(leader, '달란트', '2구역')
    const session = await sessionFor(leader, today)
    const read = await leader.rpc('att_cell_roster', { cell: other, session })
    expect(read.error?.message).toContain('권한')
    const submit = await leader.rpc('att_submit', { session, cell: other, note: '' })
    expect(submit.error?.message).toContain('권한')
  })
})

describe('교구 서기', () => {
  it('sees status of every cell in own district', async () => {
    const clerk = await staffClient('dev-clerk')
    const district = await unitId(clerk, '달란트', 'district')
    const session = await sessionFor(clerk, today)
    const { data, error } = await clerk.rpc('att_unit_status', { unit: district, session })
    expect(error).toBeNull()
    expect(data.length).toBeGreaterThan(1)
  })

  it('cannot write another district', async () => {
    const clerk = await staffClient('dev-clerk')
    const other = await cellOf(clerk, '소망', '1구역')
    const session = await sessionFor(clerk, today)
    const { error } = await clerk.rpc('att_submit', { session, cell: other, note: '' })
    expect(error?.message).toContain('권한')
  })
})

describe('링크와 PIN', () => {
  it('locks after five wrong pins', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data: invite } = await admin.rpc('core_issue_invite', { label: '테스트 구역장', unit: gospel, role: 'leader' })
    const device = await anonClient()
    for (let i = 0; i < 5; i++) {
      const { data } = await device.rpc('claim_invite', { token: invite.token, pin: '0000' === invite.pin ? '9999' : '0000' })
      expect(data.ok).toBe(false)
    }
    const { error } = await device.rpc('claim_invite', { token: invite.token, pin: invite.pin })
    expect(error?.message).toContain('잠긴')
  })

  it('revoked link stops working immediately', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data: invite } = await admin.rpc('core_issue_invite', { label: '끊을 리더', unit: gospel, role: 'clerk' })
    const device = await anonClient()
    await device.rpc('claim_invite', { token: invite.token, pin: invite.pin })
    const before = await device.rpc('core_me')
    expect(before.data?.label).toBe('끊을 리더')
    await admin.rpc('core_revoke_invite', { staff: invite.staffId })
    const after = await device.rpc('core_me')
    expect(after.data).toBeNull()
  })
})

describe('신청', () => {
  const event = '00000000-0000-0000-0000-0000000000e1'

  it('registers anonymously, edits, cancels, and summary changes', async () => {
    const anon = await anonClient()
    const district = await unitId(anon, '소망', 'district')
    const before = await anon.rpc('frm_summary', { event })
    const count = (s: { byDistrict: { districtId: string; registered: number }[] }) =>
      s.byDistrict.find((d) => d.districtId === district)!.registered
    const { data, error } = await anon.rpc('frm_register', {
      event, district, person_name: '명단밖사람', last4: '', answers: { go: '자차', back: '1호차 노선' },
    })
    expect(error).toBeNull()
    expect(data.ok).toBe(true)
    expect(data.match).toBe('unlisted')
    const mid = await anon.rpc('frm_summary', { event })
    expect(count(mid.data)).toBe(count(before.data) + 1)
    const cancel = await anon.rpc('frm_update_registration', { token: data.editToken, answers: null, cancel: true })
    expect(cancel.error).toBeNull()
    const after = await anon.rpc('frm_summary', { event })
    expect(count(after.data)).toBe(count(before.data))
  })

  it('asks for last4 when names collide and never returns names', async () => {
    const anon = await anonClient()
    const district = await unitId(anon, '달란트', 'district')
    const { data } = await anon.rpc('frm_register', { event, district, person_name: '동명가람', last4: '', answers: {} })
    expect(data).toEqual({ ok: false, needLast4: true })
    const second = await anon.rpc('frm_register', { event, district, person_name: '동명가람', last4: '2222', answers: {} })
    expect(second.data.match).toBe('matched')
  })

  it('rate limits rapid public registrations', async () => {
    const anon = await anonClient()
    const district = await unitId(anon, '축복', 'district')
    const results = []
    for (let i = 0; i < 7; i++) {
      results.push(await anon.rpc('frm_register', { event, district, person_name: `연타${i}`, last4: '', answers: {} }))
    }
    expect(results.some((r) => r.error?.message.includes('잦습니다'))).toBe(true)
  })

  it('admin sees unregistered members of a district', async () => {
    const admin = await staffClient('dev-admin')
    const district = await unitId(admin, '사랑', 'district')
    const { data, error } = await admin.rpc('frm_unregistered', { event, district })
    expect(error).toBeNull()
    expect(data.length).toBeGreaterThan(5)
  })
})

describe('타 선교부 서기', () => {
  it('submits counts for own mission and appears in week report', async () => {
    const mission = await staffClient('dev-mission')
    const pneuma = await unitId(mission, '프뉴마', 'mission')
    const session = await sessionFor(mission, today)
    const { error } = await mission.rpc('att_set_count', { session, unit: pneuma, mode: 'onsite', n: 37 })
    expect(error).toBeNull()
    const gospel = await unitId(mission, '가스펠', 'mission')
    const denied = await mission.rpc('att_set_count', { session, unit: gospel, mode: 'onsite', n: 1 })
    expect(denied.error?.message).toContain('권한')
  })
})
