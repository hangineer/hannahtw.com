# Implementation Plan: 003 關於我

**Branch**: `003-about` | **Date**: 2026-12-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-about/spec.md`

## Summary

**第二版（2026-12-15）**：第一版（T001–T053）已實作完成。spec 依 Hannah 的參考網站（antonio-ling.com/about）改版，這份計畫只處理**差異**：

| 動作 | 內容 |
|---|---|
| 刪除 | 「工作方式」（FR-5）、「工作之外 + 旅行足跡預覽」（FR-6、FR-7）以及它們的元件、資料、驗證與測試 |
| 改版 | 頭部（FR-1）：H1 改成姓名，下面是一句話身分（about.md `headline`）和 GitHub、LinkedIn、Email、「經歷 →」連結，再一條分隔線；故事移到分隔線下（FR-1a） |
| 新增 | 技術專長（FR-11，`data/skills.yml`）、寫作（FR-12，`data/resume.yml` 的 `writing`，與 006 共用）、演講與分享（FR-13，`data/talks.yml`） |
| 調整順序 | 頭部 → 故事 → 最近在做的事 → 技術專長 → 精選作品 → 寫作 → 演講與分享 → 最新文章 → 可以找我聊的事 |

技術做法：
- **三份新資料都走 site-data 模組**（同 002 的 now、services）：建置時驗證、提供虛擬模組 `#skills`、`#resume`、`#talks`，E2E 改讀 `tests/fixtures/data/` 的測試資料。
- **新區塊都是條列文字**，沒有互動，伺服器輸出 HTML 即可，JS 增加很少（R16）。
- **演講日期格式**直接用 001 的 `formatLastUpdated`（中文 `2026/06/29`、英文 `Jun 29, 2026`），不另寫函式（R14）。
- **Email 事件**新增 `source: "about"`，008 的事件表已同步（R11）。

第一版的決定（R1–R5、R7–R10）除了下方註明的地方都沿用。研究細節見 [research.md](research.md) R11–R16。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001、002）

**Primary Dependencies**: 沿用 002：Nuxt 4.7、@nuxt/content 3.17、@nuxtjs/i18n 10.8、reka-ui 2.12、Tailwind CSS 4.3、zod 3.25、yaml 2.9。**不新增套件**。

**Storage**: 無後端。建置時讀 `content/{zh,en}/about.md`、`content/{zh,en}/projects/*.md`、`content/{zh,en}/blog/*.md`，以及 `data/profile.yml`、`now.yml`、`services.yml`、`tags.yml`；第二版新增 `skills.yml`、`talks.yml`、`resume.yml`（`writing`），刪除 `life.yml`

**Testing**: Vitest 測 `formatNowMonth`、`pickFeatured`、`sortWriting`、`sortTalks`，以及 skills、resume、talks、about／作品的驗證。Playwright 測 003-AC1、AC2、AC4～AC11，用 `E2E_FIXTURES=1` 和 `/__e2e/about/*` 測試頁。另外跑 axe（深淺兩色）和 Lighthouse CI（`/about`、`/en/about`）。

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s（照片或 H1）；CLS ≤ 0.1。關於我頁沒有 JS 預算硬限制（憲章只限首頁），但 LHCI 的 153,600 bytes 斷言套用在所有頁面。

**Constraints**:
- 375 × 667 第一個畫面要放得下照片與 H1（姓名）（003-AC1）。
- 只用 tokens；文案放在 `locales/` 或內容檔。
- 新增內容不改元件；關於我頁不載入 d3。

**Scale/Scope**（第二版）：1 個頁面（中英兩版）；刪除 3 個元件、1 份資料檔、1 個圖示檔；新增 3 個元件、3 份資料（2 份新檔 + resume.yml 一個欄位）；改版 AboutIntro；驗收標準 10 條（AC3 已刪除，新增 AC8～AC11）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | 第二版的變更先寫進 spec（Session 2026-12-15，3 題），001、002、006、008、010 與 PRD 已同步。沒有待確認事項 | ✅ |
| II. 無障礙 | 單一 H1（姓名）、各區塊 `aria-labelledby`、標題層級不跳號（R8、R15）；近況月份與演講日期用 `<time>`；外部連結有「在新分頁開啟」提示（沿用 ExternalLink）；分隔線用 `<hr>`；axe 掃描深淺兩色 | ✅ |
| III. 效能 | 照片 `fetchpriority="high"`；故事維持 `hydrate-never`（R1 實測）；新區塊沒有互動、不新增依賴；刪掉旅行預覽後關於我頁少一張地圖。JS 用 LHCI 實測（R16） | ✅（需實測） |
| IV. 設計系統 | 新元件只用 tokens；不新增 token | ✅ |
| V. 測試 | 003-AC1～AC7 每條都有 Playwright 測試；互相衝突的資料情境用測試頁（R9）；純函式用 Vitest | ✅ |
| VI. 內容與程式分離 | 身分與故事在 `about.md`；專長、寫作、演講在 `data/*.yml`；作品在 `content/*/projects/`；文案在 `locales/`；格式錯誤時建置失敗（R5、R12～R14） | ✅ |
| VII. 隱私 | 只新增 `email_click` 的 `source: "about"` 值（008 事件表已加，R11），沒有新的事件或個資屬性；受 008 同意狀態控制 | ✅ |
| VIII. 簡單優先 | 不新增套件；寫作資料與 006 共用一份；日期格式重用 001 的函式；TravelPreview 的 `headingLevel` prop 只剩首頁使用，一併移除（R15） | ✅ |
| 技術基準 | 全部在憲章第 3 節範圍內 | ✅ |

**Post-design 重新檢查**（第二版）：data-model 與 contracts 沒有引入後端、Cookie、新套件或瀏覽器端模組。三份新資料都由 site-data 在建置時驗證。`/__e2e/about/*` 只在 `E2E_FIXTURES=1` 時產生。結果同上：通過。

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

第二版的變更（第一版的完整結構見 git 歷史）：

```text
app/
├── pages/about.vue                 # 改：區塊順序；拿掉 WorkStyle、LifeSection；contentSources 更新
├── components/
│   ├── AboutIntro.vue              # 改：H1 姓名、一句話身分、連結列、<hr>、故事
│   ├── SkillList.vue               # 新：技術專長（FR-11）
│   ├── WritingList.vue             # 新：寫作（FR-12）；006 之後可重用
│   ├── TalkList.vue                # 新：演講與分享（FR-13）
│   ├── TravelPreview.vue           # 改：拿掉 headingLevel prop（只剩首頁用）
│   ├── WorkStyle.vue               # 刪
│   ├── LifeSection.vue             # 刪
│   └── LifeCard.vue                # 刪
├── composables/
│   ├── useSkills.ts、useWriting.ts、useTalks.ts   # 新：讀 #skills、#resume、#talks
│   └── useLife.ts                  # 刪
├── utils/about.ts                  # 新：sortWriting、sortTalks
└── e2e/AboutVariant.vue            # 改：加 writing-empty、talks-empty
modules/
├── site-data.ts                    # 改：加 skills、resume、talks；刪 life
├── content-validate.ts             # 改：about 不再檢查 workStyle
└── e2e-fixtures.ts                 # 改：about variants 加 2 個
schemas/content.ts                  # 改：about schema 拿掉 workStyle
content/{zh,en}/about.md            # 改：headline 改成一句話身分；拿掉 workStyle
data/
├── skills.yml                      # 新：佔位 4 項
├── talks.yml                       # 新：佔位 2 筆
├── resume.yml                      # 改：加 writing（佔位 3 筆）
└── life.yml                        # 刪
public/icons/life.svg               # 刪
locales/zh-TW.json、en.json         # 改：加 about.skills／writing／talks／intro.*；刪 about.workStyle、about.life
tests/
├── e2e/003-about.spec.ts           # 改：AC1 改版、刪 AC3、加 AC8～AC11、結構測試的區塊順序
├── fixtures/data/skills.yml、talks.yml、resume.yml   # 新
└── unit/siteData.test.ts、about.test.ts、contentValidate.test.ts   # 改／新
docs/tech-spec.md                   # 改：第 2 節目錄樹、第 7 節事件
```

**Structure Decision**: 延續 001／002 的單一 Nuxt 4 專案與 `app/` 目錄：
- **資料**：`data/*.yml` 沿用「site-data 模組 + 虛擬模組」。
- **Markdown 內容**：front matter 用 `schemas/content.ts` 的 zod schema，同一份給 Nuxt Content 定義欄位，也給 content-validate 模組在建置時檢查。
- **跨頁共用的元件**：ProjectCard、LifeCard 放在 `app/components/`，005、009 直接使用。

## 實作順序（給 /speckit-tasks）

1. **刪除**：工作方式、工作之外與旅行預覽（元件、資料、驗證、文案、測試），確認 lint、typecheck、測試都乾淨。
2. **資料層**：site-data 加 skills、resume（writing）、talks 與驗證；fixtures；`sortWriting`、`sortTalks` 與 Vitest。
3. **頭部改版**：AboutIntro + about.md `headline` + 003-AC1、AC11。
4. **新區塊**（各自附 E2E）：技術專長（AC8）→ 寫作（AC9）→ 演講與分享（AC10）。
5. **收尾**：頁面順序與結構測試、axe、LHCI、quickstart、tech-spec。

## Complexity Tracking

沒有違反憲章的項目。下列是比最簡單做法多出的部分，理由如下：

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| content-validate 模組（R5） | spec 要求 `about.md`、作品格式錯誤時建置失敗；Nuxt Content 遇到錯誤只會警告並略過檔案 | 只靠 collection schema：壞掉的檔案會靜悄悄消失，例如精選作品少一個也不會有人發現 |
| 寫作資料放在 `resume.yml`（R13） | 003 與 006 都顯示同一份寫作清單 | 各放一份：更新時要改兩處，很容易不一致 |
| 003 先建作品 collection 與 ProjectCard（R4） | 精選作品（FR-4）需要作品資料，而 005 還沒做 | 等 005 做完再做 003：MVP 順序會卡住；在 003 寫一份臨時格式：005 時還要再改一次 |
