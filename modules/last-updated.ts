// 建置時產生「檔案 → 最後 commit 日期」對照表，提供 #last-updated 虛擬模組（research R8、FR-8a）。
// - 對 content/、data/ 底下每個檔案執行 git log -1 --format=%cI
// - 還沒 commit 的檔案改用檔案修改時間
// - 環境變數 LAST_UPDATED_FIXTURE 指向 JSON 檔時，直接使用該檔（只供測試，001-AC8）
// CI 必須用完整 Git 歷史（actions/checkout 的 fetch-depth: 0），否則日期都會是部署當天。
import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import { addTemplate, addTypeTemplate, defineNuxtModule } from "@nuxt/kit"

const ROOTS = ["content", "data"]

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name)
    return entry.isDirectory() ? listFiles(full) : [full]
  })
}

function gitDate(rootDir: string, file: string): string | null {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], {
      cwd: rootDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim()
    return out || null
  } catch {
    return null
  }
}

export function buildLastUpdatedMap(rootDir: string): Record<string, string> {
  const map: Record<string, string> = {}
  for (const root of ROOTS) {
    for (const full of listFiles(resolve(rootDir, root))) {
      const rel = relative(rootDir, full).split("\\").join("/")
      map[rel] = gitDate(rootDir, rel) ?? statSync(full).mtime.toISOString()
    }
  }
  return map
}

export default defineNuxtModule({
  meta: { name: "last-updated" },
  setup(_options, nuxt) {
    const fixture = process.env.LAST_UPDATED_FIXTURE
    const map = fixture
      ? JSON.parse(readFileSync(resolve(nuxt.options.rootDir, fixture), "utf8"))
      : buildLastUpdatedMap(nuxt.options.rootDir)

    const template = addTemplate({
      filename: "last-updated.mjs",
      getContents: () => `export default ${JSON.stringify(map)}\n`,
    })
    nuxt.options.alias["#last-updated"] = template.dst
    addTypeTemplate(
      {
        filename: "types/last-updated.d.ts",
        getContents: () =>
          "declare module '#last-updated' {\n  const map: Record<string, string>\n  export default map\n}\n",
      },
      { nuxt: true, node: true },
    )
  },
})
