import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { afterEach, beforeEach, describe, expect, it } from "vitest"
import { stringify } from "yaml"
import { validateContent } from "../../modules/content-validate"

// specs/003-about/data-model.md：About、Project 的規則；research R5
let root: string

const write = (rel: string, text: string) => {
  const path = join(root, rel)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}
const md = (front: Record<string, unknown>, body: string) =>
  `---\n${stringify(front)}---\n\n${body}\n`

const STORY = "第一段故事。\n\n第二段故事。"
// 005 FR-8：作品內文依序有 4 個 H2
const sections = (titles: readonly string[]) => titles.map((t) => `## ${t}\n\n一段。`).join("\n\n")
const ZH_SECTIONS = ["背景", "我的角色", "技術挑戰與解法", "成果"] as const
const EN_SECTIONS = ["Background", "My Role", "Challenges & Solutions", "Outcome"] as const
const PROJECT_BODY = { zh: sections(ZH_SECTIONS), en: sections(EN_SECTIONS) }
const about = (lang: "zh" | "en", extra: Record<string, unknown> = {}) => ({
  title: lang === "zh" ? "關於我" : "About",
  description: lang === "zh" ? "認識 Hannah" : "About Hannah",
  headline: lang === "zh" ? "嗨，我是 Hannah" : "Hi, I'm Hannah",
  ...extra,
})
const project = (lang: "zh" | "en", extra: Record<string, unknown> = {}) => ({
  title: "作品",
  summary: "一句說明",
  cover: "/images/cover",
  coverAlt: "封面",
  category: ["work"],
  tech: ["vue"],
  period: lang === "zh" ? "2024-03 – 至今" : "2024-03 – present",
  role: "前端",
  featured: true,
  order: 1,
  links: [{ label: "GitHub", url: "https://github.com/x" }],
  ...extra,
})

// 008 spec FR-1：隱私權聲明的五個 H2（data-model PrivacyDoc）
const PRIVACY_ZH = [
  "蒐集哪些資料",
  "用途",
  "保存期間與刪除",
  "分析工具與 Cookie",
  "聯絡方式",
] as const
const PRIVACY_EN = [
  "Information Collected",
  "How It's Used",
  "Retention and Deletion",
  "Analytics and Cookies",
  "Contact",
] as const
const PRIVACY_BODY = { zh: sections(PRIVACY_ZH), en: sections(PRIVACY_EN) }
const privacy = (lang: "zh" | "en", extra: Record<string, unknown> = {}) => ({
  title: lang === "zh" ? "隱私權聲明" : "Privacy",
  updatedAt: "2026-12-28",
  ...extra,
})

function writeValidSite() {
  write("data/tags.yml", stringify([{ id: "vue", name: { zh: "Vue", en: "Vue" } }]))
  write("public/images/cover.webp", "")
  write("content/zh/about.md", md(about("zh"), STORY))
  write("content/en/about.md", md(about("en"), "One.\n\nTwo."))
  write("content/zh/projects/demo.md", md(project("zh"), PROJECT_BODY.zh))
  write("content/en/projects/demo.md", md(project("en"), PROJECT_BODY.en))
  write("content/zh/privacy.md", md(privacy("zh"), PRIVACY_BODY.zh))
  write("content/en/privacy.md", md(privacy("en"), PRIVACY_BODY.en))
}

/** 只寫單一語系檔案的測試，排除 007 的中英成對錯誤（成對規則在檔尾另外測） */
const withoutPairs = (errors: string[]) => errors.filter((e) => !e.includes("缺少（"))

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "content-validate-"))
  writeValidSite()
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

const run = (fixtures = false) => validateContent(root, { fixtures })

describe("validateContent：全部合法", () => {
  it("沒有錯誤", () => {
    expect(run()).toEqual([])
  })

  it("沒有 projects 資料夾時視為 0 個作品", () => {
    rmSync(join(root, "content/zh/projects"), { recursive: true })
    rmSync(join(root, "content/en/projects"), { recursive: true })
    expect(run()).toEqual([])
  })
})

describe("About（content/*/about.md）", () => {
  it("檔案不存在", () => {
    rmSync(join(root, "content/en/about.md"))
    expect(run()).toEqual([expect.stringContaining("content/en/about.md")])
  })

  it("沒有 front matter", () => {
    write("content/zh/about.md", STORY)
    expect(run()[0]).toContain("content/zh/about.md")
  })

  it("About.title、About.description 必填", () => {
    const { title: _t, ...rest } = about("zh")
    write("content/zh/about.md", md({ ...rest, description: "" }, STORY))
    const errors = run()
    expect(errors.some((e) => e.includes("content/zh/about.md title"))).toBe(true)
    expect(errors.some((e) => e.includes("content/zh/about.md description"))).toBe(true)
  })

  it("About.description 中文 ≤ 80 字、英文 ≤ 160 字元", () => {
    write("content/zh/about.md", md(about("zh", { description: "字".repeat(81) }), STORY))
    write("content/en/about.md", md(about("en", { description: "a".repeat(161) }), "One.\n\nTwo."))
    const errors = run()
    expect(errors).toHaveLength(2)
    expect(errors[0]).toContain("content/zh/about.md description")
    expect(errors[1]).toContain("content/en/about.md description")
  })

  it("About.headline 中文 ≤ 30 字、英文 ≤ 80 字元", () => {
    write("content/zh/about.md", md(about("zh", { headline: "字".repeat(31) }), STORY))
    write("content/en/about.md", md(about("en", { headline: "a".repeat(81) }), "One.\n\nTwo."))
    const errors = run()
    expect(errors).toHaveLength(2)
    expect(errors.every((e) => e.includes("headline"))).toBe(true)
  })

  it("多出來的 workStyle（第一版的欄位）不報錯", () => {
    const extra = { workStyle: [{ title: "T", body: "B" }] }
    write("content/zh/about.md", md(about("zh", extra), STORY))
    expect(run()).toEqual([])
  })

  it("內文要有 2–4 個段落（HTML 註解不算）", () => {
    write("content/zh/about.md", md(about("zh"), "<!-- 註解 -->\n\n只有一段。"))
    expect(run()).toEqual([expect.stringContaining("content/zh/about.md：內文要有 2–4 個段落")])
    write("content/zh/about.md", md(about("zh"), "一。\n\n二。\n\n三。\n\n四。"))
    expect(run()).toEqual([])
    write("content/zh/about.md", md(about("zh"), "一。\n\n二。\n\n三。\n\n四。\n\n五。"))
    expect(run()).toHaveLength(1)
  })

  it("內文不可以有標題", () => {
    write("content/en/about.md", md(about("en"), "One.\n\n## Title\n\nTwo."))
    expect(run()).toEqual([expect.stringContaining("content/en/about.md：內文不可以有標題")])
  })
})

describe("Project（content/*/projects/*.md）", () => {
  const writeProject = (extra: Record<string, unknown>, name = "demo.md") =>
    write(`content/zh/projects/${name}`, md(project("zh", extra), PROJECT_BODY.zh))

  it("檔名只能用英文小寫、數字與 -", () => {
    write("content/zh/projects/My_Project.md", md(project("zh"), PROJECT_BODY.zh))
    expect(withoutPairs(run())).toEqual([
      expect.stringContaining("content/zh/projects/My_Project.md"),
    ])
  })

  it("Project.title、Project.role、Project.coverAlt 必填", () => {
    writeProject({ title: "", role: undefined, coverAlt: "" })
    const errors = run()
    for (const f of ["title", "role", "coverAlt"])
      expect(errors.some((e) => e.includes(`demo.md ${f}`))).toBe(true)
  })

  it("Project.summary 中文 ≤ 40 字", () => {
    writeProject({ summary: "字".repeat(41) })
    expect(run()).toEqual([expect.stringContaining("demo.md summary")])
  })

  it("Project.cover 不含副檔名，.webp 要存在", () => {
    writeProject({ cover: "/images/cover.webp" })
    expect(run()).toEqual([expect.stringContaining("demo.md cover")])
    writeProject({ cover: "/images/missing" })
    const errors = run()
    expect(errors.some((e) => e.includes("demo.md cover") && e.includes("missing.webp"))).toBe(true)
  })

  it("Project.category 只能是四個代號、至少一個、不可重複", () => {
    writeProject({ category: ["blog"] })
    expect(run()).toEqual([expect.stringContaining("demo.md category[0]")])
    writeProject({ category: [] })
    expect(run()).toEqual([expect.stringContaining("demo.md category")])
    writeProject({ category: ["work", "work"] })
    expect(run()).toEqual([expect.stringContaining("demo.md category")])
  })

  it("Project.tech 的 id 必須在 data/tags.yml", () => {
    writeProject({ tech: ["vue", "vuejs"] })
    const errors = run()
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain("content/zh/projects/demo.md tech[1]")
    expect(errors[0]).toContain("vuejs")
  })

  it("Project.period 格式：中文用「至今」、英文用「present」", () => {
    writeProject({ period: "2024/03 - 2025/01" })
    expect(run()).toEqual([expect.stringContaining("demo.md period")])
    writeProject({ period: "2024-03 – present" })
    expect(run()).toEqual([expect.stringContaining("demo.md period")])
    writeProject({ period: "2022-01 – 2023-06" })
    expect(run()).toEqual([])
  })

  it("Project.featured 是布林值，可省略", () => {
    writeProject({ featured: "yes" })
    expect(run()).toEqual([expect.stringContaining("demo.md featured")])
    writeProject({ featured: undefined })
    expect(run()).toEqual([])
  })

  it("Project.order 是整數", () => {
    writeProject({ order: 1.5 })
    expect(run()).toEqual([expect.stringContaining("demo.md order")])
  })

  it("Project.links 至少一個，url 是 https://", () => {
    writeProject({ links: [] })
    expect(run()).toEqual([expect.stringContaining("demo.md links")])
    writeProject({ links: [{ label: "x", url: "http://a.com" }] })
    expect(run()).toEqual([expect.stringContaining("demo.md links[0].url")])
  })

  it("005-AC12 缺少段落時指出檔案與缺少的標題", () => {
    write("content/zh/projects/demo.md", md(project("zh"), sections(["背景", "我的角色", "成果"])))
    expect(run()).toEqual([
      expect.stringContaining("content/zh/projects/demo.md：缺少「## 技術挑戰與解法」"),
    ])
  })

  it("H2 順序不對或多出其他 H2 時建置失敗", () => {
    write(
      "content/zh/projects/demo.md",
      md(project("zh"), sections(["我的角色", "背景", "技術挑戰與解法", "成果"])),
    )
    write("content/en/projects/demo.md", md(project("en"), sections([...EN_SECTIONS, "Extra"])))
    const errors = run()
    expect(errors).toContainEqual(
      expect.stringMatching(
        /content\/zh\/projects\/demo\.md：H2 必須依序是「背景、我的角色、技術挑戰與解法、成果」/,
      ),
    )
    expect(errors).toContainEqual(
      expect.stringMatching(/content\/en\/projects\/demo\.md：H2 必須依序是/),
    )
  })

  it("不可以有 H1；程式碼區塊與 HTML 註解裡的 # 不算；H3 可以", () => {
    write("content/zh/projects/demo.md", md(project("zh"), `# 標題\n\n${PROJECT_BODY.zh}`))
    expect(run()).toEqual([expect.stringContaining("content/zh/projects/demo.md：內文不可以有 H1")])
    write(
      "content/zh/projects/demo.md",
      md(
        project("zh"),
        `${PROJECT_BODY.zh}\n\n### 小節\n\n\`\`\`md\n## 不算\n# 也不算\n\`\`\`\n\n<!-- ## 註解 -->`,
      ),
    )
    expect(run()).toEqual([])
  })

  it("fixtures 模式讀 tests/fixtures/content 的作品", () => {
    write(
      "tests/fixtures/content/zh/projects/bad.md",
      md(project("zh", { order: "x" }), PROJECT_BODY.zh),
    )
    expect(run()).toEqual([])
    expect(withoutPairs(run(true))).toEqual([
      expect.stringContaining("tests/fixtures/content/zh/projects/bad.md"),
    ])
  })
})

it("多個錯誤時全部列出", () => {
  write("content/zh/about.md", md(about("zh", { headline: "" }), "一段。"))
  write(
    "content/zh/projects/demo.md",
    md(project("zh", { tech: ["x"], order: "1" }), PROJECT_BODY.zh),
  )
  expect(run().length).toBeGreaterThanOrEqual(4)
})

// specs/004-blog/data-model.md「BlogPost」；research R9
const post = (extra = "", body = "內文") =>
  `---\ntitle: 文章\ndescription: 摘要\ndate: 2026-12-01\ntags: [vue]\n${extra}---\n\n${body}\n`

describe("BlogPost（content/*/blog/*.md）", () => {
  beforeEach(() => {
    write("content/zh/blog/hello.md", post())
    write("content/en/blog/hello.md", post("", "Body"))
  })

  it("全部合法時沒有錯誤；外部文章的內文可以空白", () => {
    write("content/zh/blog/ext.md", post("external: https://ithelp.ithome.com.tw/articles/1\n", ""))
    expect(run()).toEqual([])
  })

  it("004-AC9 tags 有不在 data/tags.yml 的 id 時，指出檔案與標籤", () => {
    write("content/zh/blog/hello.md", post().replace("tags: [vue]", "tags: [vue, vuejs]"))
    expect(run()).toEqual([
      expect.stringMatching(/content\/zh\/blog\/hello\.md tags\[1\]：vuejs 不在 data\/tags\.yml/),
    ])
  })

  it("title、description 必填", () => {
    write("content/zh/blog/hello.md", post().replace("title: 文章\n", ""))
    write(
      "content/en/blog/hello.md",
      post("", "Body").replace("description: 摘要\n", "description: '  '\n"),
    )
    const errors = run()
    expect(errors).toContainEqual(expect.stringMatching(/content\/zh\/blog\/hello\.md title：/))
    expect(errors).toContainEqual(
      expect.stringMatching(/content\/en\/blog\/hello\.md description：/),
    )
  })

  it("date 必須是日期", () => {
    write("content/zh/blog/hello.md", post().replace("date: 2026-12-01", "date: 下週"))
    expect(run()).toEqual([expect.stringMatching(/content\/zh\/blog\/hello\.md date：/)])
  })

  it("draft 必須是布林", () => {
    write("content/zh/blog/hello.md", post("draft: maybe\n"))
    expect(run()).toEqual([expect.stringMatching(/content\/zh\/blog\/hello\.md draft：/)])
  })

  it("external 必須以 https:// 開頭", () => {
    write("content/zh/blog/hello.md", post("external: http://example.com\n"))
    expect(run()).toEqual([
      expect.stringMatching(/content\/zh\/blog\/hello\.md external：必須以 https:\/\/ 開頭/),
    ])
  })

  it("cover 必須是 / 開頭的 png、jpg，且檔案存在於 public/", () => {
    write("public/images/blog/ok.png", "")
    write("content/zh/blog/hello.md", post("cover: /images/blog/ok.png\n"))
    expect(run()).toEqual([])
    write("content/zh/blog/hello.md", post("cover: /images/blog/missing.jpg\n"))
    write("content/en/blog/hello.md", post("cover: images/x.webp\n", "Body"))
    const errors = run()
    expect(errors).toContainEqual(
      expect.stringMatching(
        /content\/zh\/blog\/hello\.md cover：找不到 public\/images\/blog\/missing\.jpg/,
      ),
    )
    expect(errors).toContainEqual(expect.stringMatching(/content\/en\/blog\/hello\.md cover：/))
  })

  it("檔名只能用英文小寫、數字與 -", () => {
    write("content/zh/blog/My Post.md", post())
    expect(withoutPairs(run())).toEqual([
      expect.stringMatching(/content\/zh\/blog\/My Post\.md：檔名/),
    ])
  })

  it("站內文章的內文不可以有 H1，也不可以空白", () => {
    write("content/zh/blog/hello.md", post("", "# 標題\n\n內文"))
    write("content/en/blog/hello.md", post("", ""))
    const errors = run()
    expect(errors).toContainEqual(expect.stringMatching(/content\/zh\/blog\/hello\.md：.*H1/))
    expect(errors).toContainEqual(expect.stringMatching(/content\/en\/blog\/hello\.md：.*空白/))
  })

  it("程式碼區塊裡的 # 不算 H1", () => {
    write("content/zh/blog/hello.md", post("", "內文\n\n```bash\n# 註解\n```"))
    expect(run()).toEqual([])
  })

  it("同時有多個錯誤時全部列出", () => {
    write(
      "content/zh/blog/hello.md",
      post("external: http://x.com\n").replace("tags: [vue]", "tags: [abc]"),
    )
    expect(run()).toHaveLength(2)
  })

  it("fixtures: true 時檢查 tests/fixtures/content/ 的文章", () => {
    write("tests/fixtures/content/zh/blog/bad.md", post().replace("tags: [vue]", "tags: [nope]"))
    expect(withoutPairs(run(true))).toEqual([
      expect.stringContaining("tests/fixtures/content/zh/blog/bad.md tags[0]：nope"),
    ])
  })
})

// 007 FR-5、data-model「ContentPair」：中英文內容以檔名成對，缺一邊就報錯
describe("中英成對（007）", () => {
  const post = (extra: Record<string, unknown> = {}) =>
    md({ title: "文章", description: "說明", date: "2026-12-01", tags: ["vue"], ...extra }, "內容")
  const pairErrors = () =>
    validateContent(root, { fixtures: false }).filter((e) => e.includes("缺少（"))

  it("兩邊都有時沒有錯誤", () => {
    write("content/zh/blog/a.md", post())
    write("content/en/blog/a.md", post())
    expect(validateContent(root, { fixtures: false })).toEqual([])
  })

  it("中有英無、英有中無都報錯，列出缺少的路徑", () => {
    write("content/zh/blog/a.md", post())
    write("content/en/blog/b.md", post())
    expect(pairErrors()).toEqual([
      "content/en/blog/a.md：缺少（content/zh/blog/a.md 已存在）",
      "content/zh/blog/b.md：缺少（content/en/blog/b.md 已存在）",
    ])
  })

  it("作品缺一邊也報錯", () => {
    write("content/zh/projects/solo.md", md(project("zh"), PROJECT_BODY.zh))
    expect(pairErrors()).toEqual([
      "content/en/projects/solo.md：缺少（content/zh/projects/solo.md 已存在）",
    ])
  })

  it("只有一邊且是草稿時不檢查；拿掉 draft 後報錯", () => {
    write("content/zh/blog/b.md", post({ draft: true }))
    expect(pairErrors()).toEqual([])
    write("content/zh/blog/b.md", post())
    expect(pairErrors()).toEqual(["content/en/blog/b.md：缺少（content/zh/blog/b.md 已存在）"])
  })

  it("兩邊都存在但一邊已發布、另一邊是草稿時報錯", () => {
    write("content/zh/blog/c.md", post())
    write("content/en/blog/c.md", post({ draft: true }))
    expect(pairErrors()).toEqual([
      "content/en/blog/c.md：缺少（content/zh/blog/c.md 已發布，這邊是草稿）",
    ])
    write("content/zh/blog/c.md", post({ draft: true }))
    expect(pairErrors()).toEqual([])
  })

  it("外部文章不檢查成對", () => {
    write("content/zh/blog/ext.md", post({ external: "https://example.com/post" }))
    expect(pairErrors()).toEqual([])
  })
})

describe("隱私權聲明（008 FR-1、data-model PrivacyDoc）", () => {
  beforeEach(writeValidSite)

  it("五個 H2 都有時沒有錯誤", () => {
    expect(validateContent(root, { fixtures: false })).toEqual([])
  })

  it("H2 順序不同也可以", () => {
    write("content/zh/privacy.md", md(privacy("zh"), sections([...PRIVACY_ZH].reverse())))
    expect(validateContent(root, { fixtures: false })).toEqual([])
  })

  it("缺少 H2 時指出檔案與標題", () => {
    write("content/zh/privacy.md", md(privacy("zh"), sections(PRIVACY_ZH.slice(0, 4))))
    write("content/en/privacy.md", md(privacy("en"), sections(PRIVACY_EN.slice(1))))
    expect(validateContent(root, { fixtures: false })).toEqual([
      "content/zh/privacy.md：缺少「## 聯絡方式」",
      "content/en/privacy.md：缺少「## Information Collected」",
    ])
  })

  it("檔案不存在時報錯", () => {
    rmSync(join(root, "content/en/privacy.md"))
    expect(validateContent(root, { fixtures: false })).toContain(
      "content/en/privacy.md：檔案不存在",
    )
  })

  it("updatedAt 缺少或格式錯誤時報錯", () => {
    write("content/zh/privacy.md", md(privacy("zh", { updatedAt: undefined }), PRIVACY_BODY.zh))
    write("content/en/privacy.md", md(privacy("en", { updatedAt: "Dec 28" }), PRIVACY_BODY.en))
    const errors = validateContent(root, { fixtures: false })
    expect(errors).toContainEqual(expect.stringContaining("content/zh/privacy.md updatedAt"))
    expect(errors).toContainEqual(expect.stringContaining("content/en/privacy.md updatedAt"))
  })
})
