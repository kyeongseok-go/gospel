import { describe, expect, it } from 'vitest'
import { anonClient, staffClient, unitId } from './client'

describe('선택지 정원', () => {
  it('rejects a choice whose option capacity is full', async () => {
    const admin = await staffClient('dev-admin')
    const gospel = await unitId(admin, '가스펠', 'mission')
    const { data: eventId, error } = await admin.rpc('frm_save_event', {
      event: {
        orgUnitId: gospel, title: '정원 검사 행사',
        questions: [{ id: 'bus', type: 'choice', label: '호차', options: ['1호차', '2호차'], required: true, optionCapacity: { '1호차': 1 } }],
      },
    })
    expect(error).toBeNull()
    const anon = await anonClient()
    const district = await unitId(anon, '임마누엘', 'district')
    const first = await anon.rpc('frm_register', { event: eventId, district, person_name: '첫탑승', last4: '', answers: { bus: '1호차' } })
    expect(first.error).toBeNull()
    const second = await (await anonClient()).rpc('frm_register', { event: eventId, district, person_name: '둘째탑승', last4: '', answers: { bus: '1호차' } })
    expect(second.error?.message).toContain('마감')
    const other = await (await anonClient()).rpc('frm_register', { event: eventId, district, person_name: '셋째탑승', last4: '', answers: { bus: '2호차' } })
    expect(other.error).toBeNull()
  })
})
