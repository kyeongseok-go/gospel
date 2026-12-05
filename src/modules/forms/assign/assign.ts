// 배정 순수 로직. 입력은 바꾸지 않고 새 값을 돌려준다.
import type { AssignChange, Assignment, Bundle, BundleLoad, GroupRow, Person } from './types'

/** 묶음 이름 입력(줄마다 하나)을 이름 목록으로. 빈 줄은 버린다. */
export function parseBundleNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

/** 저장된 배정(before)과 화면의 배정(after)을 견줘 바뀐 사람만 뽑는다. 없던 키는 배정 없음(null)으로 본다. */
export function changedAssignments(before: Assignment, after: Assignment): AssignChange[] {
  return Object.entries(after)
    .filter(([id, groupId]) => (before[id] ?? null) !== groupId)
    .map(([registrationId, groupId]) => ({ registrationId, groupId }))
}

/** 묶음별 인원과 정원 초과 여부. 없는 묶음을 가리키는 배정은 세지 않는다. */
export function bundleLoads(bundles: readonly Bundle[], assignment: Assignment): BundleLoad[] {
  const counts = new Map<string, number>()
  for (const groupId of Object.values(assignment)) {
    if (groupId !== null) counts.set(groupId, (counts.get(groupId) ?? 0) + 1)
  }
  return bundles.map((b) => {
    const count = counts.get(b.id) ?? 0
    return { groupId: b.id, name: b.name, count, capacity: b.capacity, over: b.capacity !== null && count > b.capacity }
  })
}

export interface BundlesView {
  bundles: Bundle[]
  assignment: Record<string, string>
}

/** frm_groups 행(묶음 × 사람)에서 한 종류의 묶음 목록과 배정을 만든다. 묶음은 sort 순. */
export function bundlesFromRows(rows: readonly GroupRow[], kind: string): BundlesView {
  const ofKind = rows.filter((r) => r.kind === kind)
  const seen = new Map<string, Bundle & { sort: number }>()
  const assignment: Record<string, string> = {}
  for (const r of ofKind) {
    if (!seen.has(r.group_id)) seen.set(r.group_id, { id: r.group_id, name: r.name, capacity: r.capacity, sort: r.sort })
    if (r.registration_id) assignment[r.registration_id] = r.group_id
  }
  const bundles = [...seen.values()]
    .sort((a, b) => a.sort - b.sort)
    .map(({ id, name, capacity }) => ({ id, name, capacity }))
  return { bundles, assignment }
}

/** 행에 나온 종류들(처음 나온 순). */
export function kindsOfRows(rows: readonly GroupRow[]): string[] {
  return [...new Set(rows.map((r) => r.kind))]
}

export type SplitPerson = Person & { groupId?: string | null }

export interface SplitResult {
  assignment: Record<string, string | null>
  /** 정원이 모자라 자리를 못 얻은 사람 id. */
  unplaced: string[]
}

/** 가장 비어 있는(인원 적은) 묶음. 동률이면 앞 묶음. 정원이 찬 묶음은 건너뛴다. */
function emptiestIndex(bundles: readonly Bundle[], counts: readonly number[]): number {
  let best = -1
  bundles.forEach((b, i) => {
    if (b.capacity !== null && counts[i] >= b.capacity) return
    if (best === -1 || counts[i] < counts[best]) best = i
  })
  return best
}

/**
 * 균등 나누기. 교구 순으로 줄 세운 사람들을 묶음 수만큼 연속 블록으로 자른다(같은 교구가 가능한 한 같은 묶음).
 * keepExisting 이면 이미 있는 묶음 배정은 두고 아직 배정 안 된 사람만 나누며, 기존 인원을 더해 고르게 맞춘다.
 * 정원이 있으면 넘지 않으며, 자리가 없는 사람은 unplaced 로 남기고 배정은 null.
 */
export function splitEvenly(people: readonly SplitPerson[], bundles: readonly Bundle[], opts: { keepExisting: boolean }): SplitResult {
  const validIds = new Set(bundles.map((b) => b.id))
  const assignment: Record<string, string | null> = {}
  const counts = bundles.map(() => 0)
  const indexOf = new Map(bundles.map((b, i) => [b.id, i]))
  const targets: SplitPerson[] = []

  for (const p of people) {
    const keep = opts.keepExisting && p.groupId != null && validIds.has(p.groupId)
    if (keep) {
      assignment[p.id] = p.groupId as string
      counts[indexOf.get(p.groupId as string) as number] += 1
    } else {
      assignment[p.id] = null
      targets.push(p)
    }
  }

  const sorted = targets
    .map((p, order) => ({ p, order }))
    .sort((a, b) => a.p.districtRank - b.p.districtRank || a.p.name.localeCompare(b.p.name, 'ko') || a.order - b.order)
    .map(({ p }) => p)

  const quotas = bundles.map(() => 0)
  let placed = 0
  for (; placed < sorted.length; placed += 1) {
    const i = emptiestIndex(bundles, counts)
    if (i === -1) break
    counts[i] += 1
    quotas[i] += 1
  }

  let cursor = 0
  bundles.forEach((b, i) => {
    for (const p of sorted.slice(cursor, cursor + quotas[i])) assignment[p.id] = b.id
    cursor += quotas[i]
  })
  return { assignment, unplaced: sorted.slice(placed).map((p) => p.id) }
}
