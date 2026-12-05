// 2만 명 시드에서 주요 화면 쿼리 시간을 잰다(목표 각 300ms 이하). 실행: scripts/measure-scale.sh
import { cellOf, staffClient, unitId } from './client.ts'

const EVENT = '00000000-0000-0000-0000-0000000000e1'
const RUNS = 5

async function time(label: string, fn: () => Promise<{ error: unknown; data: unknown }>) {
  await fn() // 예열
  const samples: number[] = []
  let rows = 0
  for (let i = 0; i < RUNS; i++) {
    const t = performance.now()
    const { error, data } = await fn()
    samples.push(performance.now() - t)
    if (error) throw new Error(`${label}: ${JSON.stringify(error)}`)
    rows = Array.isArray(data) ? data.length : 1
  }
  samples.sort((a, b) => a - b)
  const median = samples[Math.floor(RUNS / 2)]
  const max = samples[RUNS - 1]
  process.stdout.write(`${label}\t중앙 ${median.toFixed(0)}ms\t최대 ${max.toFixed(0)}ms\t행 ${rows}\t${max <= 300 ? '통과' : '초과'}\n`)
  return max
}

const admin = await staffClient('dev-admin')
const gospel = await unitId(admin, '가스펠', 'mission')
const district = await unitId(admin, '규모교구7', 'district')
const cell = await cellOf(admin, '규모교구7', '13구역')
const { data: types } = await admin.from('att_service_type').select('id').eq('name', '주일 대예배')
const { data: session } = await admin.rpc('att_ensure_session', { service_type: types![0].id, on_date: '2026-12-06' })

const results = [
  await time('리더 구역 화면(att_cell_roster)', () => admin.rpc('att_cell_roster', { cell, session })),
  await time('교구 합계(att_unit_status)', () => admin.rpc('att_unit_status', { unit: district, session })),
  await time('선교부 주간 표(att_week_report)', () => admin.rpc('att_week_report', { unit: gospel, sunday: '2026-12-06' })),
  await time('미신청자 목록(frm_unregistered)', () => admin.rpc('frm_unregistered', { event: EVENT, district })),
  await time('명단 검색(core_search_people)', () => admin.rpc('core_search_people', { unit: gospel, q: '가온', page: 0 })),
  await time('명단 첫 쪽(core_search_people)', () => admin.rpc('core_search_people', { unit: gospel, q: '', page: 0 })),
]
process.exit(results.every((ms) => ms <= 300) ? 0 : 1)
