/** 排序與挑選精選作品需要的欄位 */
type Sortable = { order: number; period: string; featured?: boolean }

/** period 的開始年月，例如「2024-03 – 至今」→「2024-03」 */
const periodStart = (period: string) => period.slice(0, 7)

/**
 * 作品的順序（關於我的精選作品、005 的作品列表與上一個／下一個共用）：
 * order 小的在前；order 相同時，開始年月新的在前。
 */
export function compareProjects(a: Sortable, b: Sortable): number {
  return a.order - b.order || periodStart(b.period).localeCompare(periodStart(a.period))
}

/** 關於我的精選作品：featured 為 true 的作品依上面的順序取前幾個（預設 3 個） */
export function pickFeatured<T extends Sortable>(projects: readonly T[], limit = 3): T[] {
  return projects
    .filter((p) => p.featured)
    .sort(compareProjects)
    .slice(0, limit)
}
