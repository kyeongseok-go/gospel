import type { OrgUnit, TreeNode, UnitKind } from './types'

const MAX_DEPTH = 32

const bySortThenName = (a: OrgUnit, b: OrgUnit): number => a.sort - b.sort || a.name.localeCompare(b.name, 'ko')

function childrenIndex(units: readonly OrgUnit[]): Map<string, OrgUnit[]> {
  const index = new Map<string, OrgUnit[]>()
  for (const unit of units) {
    if (unit.parentId === null) continue
    index.set(unit.parentId, [...(index.get(unit.parentId) ?? []), unit])
  }
  return index
}

/** 평면 목록에서 rootId 아래 트리를 만든다. 깊이 제한 없음(순환 방어용 상한만 있다). 입력은 바꾸지 않는다. */
export function buildTree(units: readonly OrgUnit[], rootId: string): TreeNode {
  const index = childrenIndex(units)
  const seen = new Set<string>()
  const make = (unit: OrgUnit, depth: number): TreeNode => {
    seen.add(unit.id)
    const kids = depth >= MAX_DEPTH ? [] : [...(index.get(unit.id) ?? [])].sort(bySortThenName)
    return {
      unit,
      depth,
      children: kids.filter((k) => !seen.has(k.id)).map((k) => make(k, depth + 1)),
    }
  }
  const root = units.find((u) => u.id === rootId) ?? {
    id: rootId, parentId: null, kind: 'mission' as UnitKind, name: '', sort: 0, archived: false,
  }
  return make(root, 0)
}

/** 트리를 화면 순서(깊이 우선)로 펼친다. */
export function flattenTree(node: TreeNode): TreeNode[] {
  return [node, ...node.children.flatMap(flattenTree)]
}

/** unitId 아래(자기 제외) 모든 단위 id. */
export function descendantIds(units: readonly OrgUnit[], unitId: string): Set<string> {
  const index = childrenIndex(units)
  const out = new Set<string>()
  const stack = [unitId]
  while (stack.length > 0) {
    const current = stack.pop() as string
    for (const kid of index.get(current) ?? []) {
      if (out.has(kid.id)) continue
      out.add(kid.id)
      stack.push(kid.id)
    }
  }
  return out
}

/** rootId 자신과 그 아래 모든 단위. */
export function subtreeUnits(units: readonly OrgUnit[], rootId: string): OrgUnit[] {
  const below = descendantIds(units, rootId)
  return units.filter((u) => u.id === rootId || below.has(u.id))
}

/** unitId 를 옮길 수 있는 새 상위 후보: root 안에서, 자기·자기 하위·보관된 것·구역(cell)은 뺀다. */
export function moveTargets(units: readonly OrgUnit[], rootId: string, unitId: string): OrgUnit[] {
  const banned = descendantIds(units, unitId)
  banned.add(unitId)
  return subtreeUnits(units, rootId).filter((u) => !banned.has(u.id) && !u.archived && u.kind !== 'cell')
}

const NEXT_KIND: Readonly<Record<UnitKind, UnitKind>> = {
  bureau: 'district',
  mission: 'district',
  district: 'cell',
  region: 'cell',
  cell: 'cell',
}

/** 하위 추가 때 기본으로 고를 종류. */
export function defaultChildKind(parentKind: UnitKind): UnitKind {
  return NEXT_KIND[parentKind]
}
