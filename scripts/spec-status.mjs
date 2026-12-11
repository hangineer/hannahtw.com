// 列出 specs/ 底下每個功能的狀態，全部從檔案推算，spec 裡不手寫狀態。
// 判斷順序（先符合的為準）：
//   1. 有 tasks.md      → 實作中 n/m，或全部打勾時「完成」
//   2. 有 plan.md       → 已規劃，待拆任務
//   3. spec 有未決事項  → 待釐清（「## 待決事項」裡的 - [ ]，或 [NEEDS CLARIFICATION]）
//   4. 版本還沒輪到     → 排在 V1.1（等 MVP 完成）
//   5. 其他             → 可以開始
// 用法：pnpm spec:status
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const specsDir = new URL('../specs/', import.meta.url).pathname
// 版本先後順序，與 docs/prd.md「4. 範圍」一致
const VERSION_ORDER = ['MVP', 'V1.1', 'V2']

const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '')

// 回傳不在 code block 裡的行
function linesOutsideFences(text) {
  let inFence = false
  return text.split('\n').filter((line) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
      return false
    }
    return !inFence
  })
}

function countTasks(text) {
  let done = 0
  let total = 0
  for (const line of linesOutsideFences(text)) {
    const m = line.match(/^\s*- \[([ xX])\]/)
    if (!m) continue
    total++
    if (m[1] !== ' ') done++
  }
  return { done, total }
}

function readVersion(spec) {
  const line = spec.split('\n').find((l) => /^-\s*版本[：:]/.test(l)) ?? ''
  return line.match(/MVP|V\d+(?:\.\d+)?/)?.[0] ?? 'MVP'
}

function countOpenQuestions(spec) {
  let inSection = false
  let open = 0
  for (const line of linesOutsideFences(spec)) {
    if (/^## /.test(line)) inSection = /^## 待決事項/.test(line)
    if (inSection && /^\s*- \[ \]/.test(line)) open++
    open += (line.match(/\[NEEDS CLARIFICATION/g) ?? []).length
  }
  return open
}

const features = readdirSync(specsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && /^\d{3}-/.test(d.name))
  .map((d) => {
    const dir = join(specsDir, d.name)
    const spec = read(join(dir, 'spec.md'))
    const tasks = read(join(dir, 'tasks.md'))
    return {
      name: d.name,
      version: readVersion(spec),
      spec,
      hasSpec: spec !== '',
      hasPlan: existsSync(join(dir, 'plan.md')),
      hasTasks: tasks !== '',
      tasks: countTasks(tasks),
    }
  })
  .sort((a, b) => a.name.localeCompare(b.name))

const isDone = (f) => f.hasTasks && f.tasks.total > 0 && f.tasks.done === f.tasks.total

// 目前版本 = 還有功能沒完成的最早版本
const currentVersion =
  VERSION_ORDER.find((v) => features.some((f) => f.version === v && !isDone(f))) ??
  VERSION_ORDER.at(-1)
const versionRank = (v) => {
  const i = VERSION_ORDER.indexOf(v)
  return i === -1 ? VERSION_ORDER.length : i
}

function statusOf(f) {
  if (!f.hasSpec) return '缺 spec.md'
  if (f.hasTasks) {
    const { done, total } = f.tasks
    if (total === 0) return 'tasks.md 沒有任務'
    if (done === 0) return `待實作 0/${total}（/speckit-implement）`
    return done === total ? `完成 ${done}/${total}` : `實作中 ${done}/${total}`
  }
  if (f.hasPlan) return '已規劃，待拆任務（/speckit-tasks）'
  const open = countOpenQuestions(f.spec)
  if (open > 0) return `待釐清 ${open} 項（/speckit-clarify）`
  if (versionRank(f.version) > versionRank(currentVersion)) {
    return `排在 ${f.version}（等 ${currentVersion} 完成）`
  }
  return '可以開始（/speckit-plan）'
}

console.log(`目前版本：${currentVersion}\n`)
const width = Math.max(...features.map((f) => f.name.length)) + 2
for (const f of features) {
  console.log(f.name.padEnd(width) + `${f.version.padEnd(6)}` + statusOf(f))
}
