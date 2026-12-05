import { describe, expect, it } from 'vitest'
import { assignedChoiceGroups } from './assigned'
import type { GroupRow } from '../forms/assign/types'
import type { RegistrationRow } from '../forms/types'

const row = (over: Partial<GroupRow>): GroupRow => ({
  group_id: 'g1', kind: '차량', name: '1호차', capacity: null, sort: 1, registration_id: null, person_name: null, district_name: null, ...over,
})
const reg = (id: string, name: string, status: RegistrationRow['status'] = 'registered'): RegistrationRow => ({
  id, district_id: 'd', district_name: '소망', name, answers: {}, status, match: 'matched', paid: false, created_at: '',
})

describe('assignedChoiceGroups', () => {
  it('turns groups into board columns, keeping empty ones', () => {
    const rows = [
      row({ registration_id: 'r1', person_name: '가', district_name: '소망' }),
      row({ group_id: 'g2', name: '2호차', sort: 2 }),
    ]
    const board = assignedChoiceGroups(rows, [reg('r1', '가')])
    expect(board?.label).toBe('차량')
    expect(board?.groups).toEqual([
      { option: '1호차', members: [{ name: '가', districtName: '소망', status: 'registered' }] },
      { option: '2호차', members: [] },
    ])
  })

  it('appends registered people nobody placed as 미배정', () => {
    const rows = [row({ registration_id: 'r1', person_name: '가', district_name: '소망' })]
    const board = assignedChoiceGroups(rows, [reg('r1', '가'), reg('r2', '나'), reg('r3', '다', 'cancelled'), reg('r4', '라', 'waitlist')])
    expect(board?.groups.at(-1)).toEqual({ option: '미배정', members: [{ name: '나', districtName: '소망', status: 'registered' }] })
  })

  it('prefixes the kind when there is more than one', () => {
    const rows = [row({}), row({ group_id: 'g9', kind: '조', name: 'A조' })]
    const board = assignedChoiceGroups(rows, [])
    expect(board?.label).toBe('차량·조')
    expect(board?.groups.map((g) => g.option)).toEqual(['차량 1호차', '조 A조'])
  })

  it('returns null when there are no groups at all', () => {
    expect(assignedChoiceGroups([], [reg('r1', '가')])).toBeNull()
  })

  it('does not mutate inputs', () => {
    const rows = [row({ registration_id: 'r1', person_name: '가', district_name: '소망' })]
    const regs = [reg('r1', '가')]
    const a = JSON.stringify([rows, regs])
    assignedChoiceGroups(rows, regs)
    expect(JSON.stringify([rows, regs])).toBe(a)
  })
})
