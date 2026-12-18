# Implementation Plan: 003 關於我

**Branch**: `003-about` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-about/spec.md`

## Summary

依 Hannah 的參考網站（antonio-ling.com/about）做關於我頁，由上而下：頭部（照片、姓名、一句話身分、連結）→ 故事 → 最近在做的事 → 專業技術 → 精選作品 → 寫作 → 內外部演講 → 最新文章 → 可以找我聊的事。

技術做法：
- **重用 002**：最新文章、服務卡片、`pickNowItems` 直接共用；ServicesSection 的標題、副標改成 props（R1、R6）。
- **故事**用 Nuxt Content 渲染、`hydrate-never`，不下載 Markdown 渲染程式（R1）。
- **作品 collection 與 ProjectCard 先照 005 的格式建**，精選作品直接用（R4）。
- **建置時的內容檢查**：新模組 content-validate 檢查 about.md 與作品的 front matter，錯誤時建置失敗（R5）。
- **專業技術、寫作、演講都走 site-data 模組**（同 002 的 now、services）：建置時驗證、提供虛擬模組 `#skills`、`#resume`、`#talks`，E2E 改讀 `tests/fixtures/data/` 的測試資料（R10～R12）。
- **新區塊都是條列文字**，沒有互動，伺服器輸出 HTML 即可（R13）。
- **演講日期格式**直接用 001 的 `formatLastUpdated`，不另寫函式（R12）。
- **Email 事件**新增 `source: "about"`，008 的事件表已同步（R2）。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001、002）

**Primary Dependencies**: 沿用 002：Nuxt 4.7、@nuxt/content 3.17、@nuxtjs/i18n 10.8、reka-ui 2.12、Tailwind CSS 4.3、zod 3.25、yaml 2.9。**不新增套件**。

**Storage**: 無後端。建置時讀 `content/{zh,en}/about.md`、`content/{zh,en}/projects/*.md`、`content/{zh,en}/blog/*.md`，以及 `data/profile.yml`、`now.yml`、`services.yml`、`tags.yml`、`skills.yml`、`talks.yml`、`resume.yml`（`writing`）

**Testing**: Vitest 測 `formatNowMonth`、`pickFeatured`、`sortWriting`、`sortTalks`，以及 skills、resume、talks、about／作品的驗證。Playwright 測 003-AC1、AC2、AC4～AC11，用 `E2E_FIXTURES=1` 和 `/__e2e/about/*` 測試頁。另外跑 axe（深淺兩色）和 Lighthouse CI（`/about`、`/en/about`）。

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s（照片或 H1）；CLS ≤ 0.1。關於我頁沒有 JS 預算硬限制（憲章只限首頁），但 LHCI 的 153,600 bytes 斷言套用在所有頁面。

**Constraints**:
- 375 × 667 第一個畫面要放得下照片與 H1（姓名）（003-AC1）。
- 只用 tokens；文案放在 `locales/` 或內容檔。
- 新增內容不改元件；關於我頁不載入 d3。

**Scale/Scope**：1 個頁面（中英兩版）；新增元件約 7 個（AboutIntro、NowList、SkillList、FeaturedProjects、ProjectCard、WritingList、TalkList）；1 個新模組（content-validate）；驗收標準 10 條

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（Session 2026-12-11、2026-12-15），001、002、006、008 與 PRD 已同步。沒有待確認事項 | ✅ |
| II. 無障礙 | 單一 H1（姓名）、各區塊 `aria-labelledby`、標題層級不跳號（R7）；近況月份與演講日期用 `<time>`；外部連結有「在新分頁開啟」提示（沿用 ExternalLink）；分隔線用 `<hr>`；axe 掃描深淺兩色 | ✅ |
| III. 效能 | 照片 `fetchpriority="high"`；故事維持 `hydrate-never`（R1 實測）；新區塊沒有互動、不新增依賴。JS 用 LHCI 實測（R13） | ✅（需實測） |
| IV. 設計系統 | 新元件只用 tokens；不新增 token | ✅ |
| V. 測試 | 003-AC1、AC2、AC4～AC11 每條都有 Playwright 測試；互相衝突的資料情境用測試頁（R8）；純函式用 Vitest | ✅ |
| VI. 內容與程式分離 | 身分與故事在 `about.md`；專長、寫作、演講在 `data/*.yml`；作品在 `content/*/projects/`；文案在 `locales/`；格式錯誤時建置失敗（R5、R10～R12） | ✅ |
| VII. 隱私 | 只新增 `email_click` 的 `source: "about"` 值（008 事件表已加，R2），沒有新的事件或個資屬性；受 008 同意狀態控制 | ✅ |
| VIII. 簡單優先 | 不新增套件；寫作資料與 006 共用一份；日期格式重用 001 的函式 | ✅ |
| 技術基準 | 全部在憲章第 3 節範圍內 | ✅ |

**Post-design 重新檢查**：data-model 與 contracts 沒有引入後端、Cookie、新套件或瀏覽器端模組。資料都由 site-data 或 content-validate 在建置時驗證。`/__e2e/about/*` 只在 `E2E_FIXTURES=1` 時產生。結果同上：通過。

## Project Structure

### Documentation (this feature)

```text
specs/003-about/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1：頁面區塊、元件介面、共用函式、測試頁
└── tasks.md             # Phase 2（/speckit-tasks 產生）
```

### Source Code (repository root)

```text
app/
├── pages/about.vue                 # 區塊順序、contentSources
├── components/
│   ├── AboutIntro.vue              # 照片、H1 姓名、一句話身分、連結列、<hr>、故事
│   ├── NowList.vue                 # 最近在做的事（FR-2）
│   ├── SkillList.vue               # 專業技術（FR-11）
│   ├── FeaturedProjects.vue        # 精選作品（FR-4）
│   ├── ProjectCard.vue             # 作品卡片；005 共用
│   ├── WritingList.vue             # 寫作（FR-12）；006 共用
│   ├── TalkList.vue                # 內外部演講（FR-13）
│   └── ServicesSection.vue         # 改：標題、副標、「聊聊合作」改成 props
├── composables/
│   ├── useLatestPosts.ts           # 從首頁抽出，兩頁共用
│   ├── useFeaturedProjects.ts      # 精選作品查詢
│   └── useSkills.ts、useWriting.ts、useTalks.ts   # 讀 #skills、#resume、#talks
├── utils/
│   ├── now.ts                      # 加 formatNowMonth
│   ├── project.ts                  # compareProjects、pickFeatured；005 共用
│   └── about.ts                    # sortWriting、sortTalks
└── e2e/AboutVariant.vue            # /__e2e/about/* 測試頁
modules/
├── site-data.ts                    # 改：加 skills、resume、talks
├── content-validate.ts             # 新：about.md、作品的 front matter 檢查
└── e2e-fixtures.ts                 # 改：about variants
schemas/content.ts                  # about、projects 的 zod schema
content/{zh,en}/about.md
data/skills.yml、talks.yml、resume.yml（writing）
locales/zh-TW.json、en.json         # 改：加 about.*、now.*
tests/
├── e2e/003-about.spec.ts
├── fixtures/content/、fixtures/data/skills.yml、talks.yml、resume.yml
└── unit/siteData.test.ts、about.test.ts、contentValidate.test.ts
docs/tech-spec.md                   # 改：第 2 節目錄樹、第 7 節事件
```

**Structure Decision**: 延續 001／002 的單一 Nuxt 4 專案與 `app/` 目錄：
- **資料**：`data/*.yml` 沿用「site-data 模組 + 虛擬模組」。
- **Markdown 內容**：front matter 用 `schemas/content.ts` 的 zod schema，同一份給 Nuxt Content 定義欄位，也給 content-validate 模組在建置時檢查。
- **跨頁共用的元件**：ProjectCard 放在 `app/components/`，005 直接使用。

## 實作順序（給 /speckit-tasks）

1. **基礎**：作品 collection、`schemas/content.ts`、content-validate、`useLatestPosts`、ServicesSection 的 props。
2. **資料層**：site-data 加 skills、resume（writing）、talks 與驗證；fixtures；`formatNowMonth`、`pickFeatured`、`sortWriting`、`sortTalks` 與 Vitest。
3. **頭部與故事**：AboutIntro + about.md `headline` + 003-AC1、AC11。
4. **各區塊**（各自附 E2E）：最近在做的事（AC2、AC6）→ 專業技術（AC8）→ 精選作品（AC5、AC7）→ 寫作（AC9）→ 內外部演講（AC10）→ 可以找我聊的事（AC4）。
5. **收尾**：頁面順序與結構測試、axe、LHCI、quickstart、tech-spec。

## Complexity Tracking

沒有違反憲章的項目。下列是比最簡單做法多出的部分，理由如下：

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| content-validate 模組（R5） | spec 要求 `about.md`、作品格式錯誤時建置失敗；Nuxt Content 遇到錯誤只會警告並略過檔案 | 只靠 collection schema：壞掉的檔案會靜悄悄消失，例如精選作品少一個也不會有人發現 |
| 寫作資料放在 `resume.yml`（R13） | 003 與 006 都顯示同一份寫作清單 | 各放一份：更新時要改兩處，很容易不一致 |
| 003 先建作品 collection 與 ProjectCard（R4） | 精選作品（FR-4）需要作品資料，而 005 還沒做 | 等 005 做完再做 003：MVP 順序會卡住；在 003 寫一份臨時格式：005 時還要再改一次 |
