// 블록을 N 단에 고르게 나눈다. CSS columns 는 이미지로 뽑을 때 단이 잘려서 직접 나눈다.
export function balanceColumns<T>(items: readonly T[], count: number, weight: (item: T) => number): T[][] {
  const columnCount = Math.max(1, count)
  const columns: T[][] = Array.from({ length: columnCount }, () => [])
  const loads: number[] = Array.from({ length: columnCount }, () => 0)
  for (const item of items) {
    const target = loads.indexOf(Math.min(...loads))
    columns[target] = [...columns[target], item]
    loads[target] += weight(item)
  }
  return columns
}
