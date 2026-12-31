# Implementation Plan: 003 關於我

**Branch**: `003-about` | **Date**: 2026-12-30（初版 2026-12-15） | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-a## Summary

**2026-12-30 改版**：經歷頁（006）整頁併入關於我。由上而下：頭部（照片、姓名、一句話身分、GitHub／LinkedIn／Email）→ 故事 → 工作經歷 → 專業技術 → 精選作品 → 內外部演講 → 寫作 → 社群與證照 → 提供的服務。拿掉「最近在做的事」「最新文章」與「經歷 →」；`/resume` 刪除、不轉址；不保留年資、期望職位與列印履歷。

技術做法：
- **經歷搬家**：時間軸、社群與證照的 template 從 `pages/resume.vue` 搬進 `pages/about.vue`；`app/utils/resume.ts` 與它的單元測試原封不動沿用（R14）。
- **刪除**：`pages/resume.vue`、`NowList`、`formatNowMonth`、`/__e2e/about/now-*`、導覽的 `resume`、006 的 E2E（R15、R16、R20）。
- **時間軸版面**改用 `md:`，刪除只給列印用的 `wide` variant；全站列印規則保留（R17）。
- **`resume.yml`** 刪 `years`、`title`，出現時建置失敗（R18）。
- **社群與證照**標題固定，志工、證照各自有資料才輸出小標（FR-7b）。
- **服務卡片與視窗**沿用 002 的 ServicesSection（002 plan 負責），這裡只傳 `source="about"`。

沿用初版的做法：故事用 Nuxt Content `hydrate-never`（R1）；作品 collection 與 ProjectCard（R4）；content-validate（R5）；skills、resume、talks 走 site-data 模組（R10～R12）。

 的事件表已同步（R2）。

## Technical Context

**Language/Version**: TypeScript 5（strict），Node 24，pnpm 12（同 001、002）

**Primary Dependencies**: 沿用 002：Nuxt 4.7、@nuxt/content 3.17、@nuxtjs/i18n 10.8、reka-ui 2.12、Tailwind CSS 4.3、zod 3.25、yaml 2.9。**不新增套件**。

**Storage**: 無後端。建置時讀 `content/{zh,en}/about.md`、`content/{zh,en}/projects/*.md`，以及 `data/profile.yml`、`services.yml`、`tags.yml`、`skills.yml`、`talks.yml`、`resume.yml`（`work`、`writing`、`volunteer`、`certifications`）

**Testing**: Vitest 測 `pickFeatured`、`sortWriting`、`sortTalks`、`sortWork`、`sortVolunteer`、`sortCertifications`、`formatYearMonth`，以及 skills、resume（含 `years`／`title` 報錯）、talks、about／作品的驗證。Playwright 測 003-AC1、AC3～AC5、AC8～AC16，用 `E2E_FIXTURES=1` 的 fixture 資料。另外跑 axe（深淺兩色）和 Lighthouse CI（`/about`、`/en/about`）。

**Target Platform**: 靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**Project Type**: 靜態網站（單一 Nuxt 專案，無後端）

**Performance Goals**: Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s（照片或 H1）；CLS ≤ 0.1。關於我頁沒有 JS 預算硬限制（憲章只限首頁），但 LHCI 的 153,600 bytes 斷言套用在所有頁面。

**Constraints**:
- 375 × 667 第一個畫面要放得下照片與 H1（姓名）（003-AC1）。
- 只用 tokens；文案放在 `locales/` 或內容檔。
- 新增內容不改元件；關於我頁不載入 d3。

**Scale/Scope**：1 個頁面（中英兩版）；元件 FeaturedProjects、ProjectCard（沿用）；頭部、故事、工作經歷、專業技術、內外部演講、寫作、社群與證照只有這頁用，寫在 `pages/about.vue`（2026-12-31 拿掉 E2E 測試頁後不再拆元件）；刪除 1 頁（`/resume`）與 NowList；驗收標準 12 條

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 檢查 | 結果 |
|---|---|---|
| I. 規格優先 | spec 已 clarify（Session 2026-12-11、2026-12-15、2026-12-30）；001、002、006（標為已取代）、007、008 已同步。沒有待確認事項 | ✅ |
| II. 無障礙 | 單一 H1（姓名）、各區塊 `aria-labelledby`、標題層級不跳號（R7）；工作年月、演講日期、證照日期用 `<time>`；時間軸的線與圓點 `aria-hidden`，年月只用 grid 移位、DOM 順序不變；外部連結有「在新分頁開啟」提示（沿用 ExternalLink）；分隔線用 `<hr>`；axe 掃描深淺兩色 | ✅ |
| III. 效能 | 照片 `fetchpriority="high"`；故事維持 `hydrate-never`（R1 實測）；新區塊沒有互動、不新增依賴；拿掉兩個區塊。JS 用 LHCI 實測（R13、R21） | ✅（需實測） |
| IV. 設計系統 | 新元件只用 tokens；不新增 token | ✅ |
| V. 測試 | 003-AC1、AC3～AC5、AC7～AC16 每條都有 Playwright 測試；006 的時間軸測試搬進 003（R20）；互相衝突的資料情境用測試頁（R8）；純函式用 Vitest | ✅ |
| VI. 內容與程式分離 | 身分與故事在 `about.md`；經歷、專長、寫作、演講、志工、證照在 `data/*.yml`；作品在 `content/*/projects/`；文案在 `locales/`；格式錯誤時建置失敗（R5、R10～R12） | ✅ |
| VII. 隱私 | 只新增 `email_click` 的 `source: "about"` 值（008 事件表已加，R2）；工作成果遵守「不寫內部系統名稱、架構細節、數據」（FR-2b，內容規範）；受 008 同意狀態控制 | ✅ |
| VIII. 簡單優先 | 不新增套件；少一個頁面；刪掉沒人用的 NowList、`formatNowMonth`、`wide` variant；經歷邏輯原封不動沿用 | ✅ |
| 1. 網站定位 | 「經歷是關於我的其中一個區塊，不是網站主角」（2026-12-30 措辭配合本次改版，未升版） | ✅ |
| 技術基準 | 全部在憲章第 3 節範圍內 | ✅ |

**Post-design 重新檢查（2026-12-30）**：data-model 與 contracts 沒有引入後端、Cookie、新套件或瀏覽器端模組；刪除 `/resume` 不影響 008 的橫幅列印規則（R17）。資料都由 site-data 或 content-validate 在建置時驗證。E2E fixture 只在 `E2E_FIXTURES=1` 時使用。結果同上：通過。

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
├── pages/
│   ├── about.vue                   # 改：區塊順序、contentSources；搬入工作經歷、社群與證照
│   └── resume.vue                  # 刪除
├── components/
│   ├── NowList.vue、WritingList.vue、TalkList.vue   # 刪除（後兩個併回 about.vue）
│   ├── FeaturedProjects.vue、ProjectCard.vue   # 沿用
│   └── ServicesSection.vue         # 002 改（服務視窗）
├── utils/
│   ├── now.ts                      # 改：刪 formatNowMonth
│   ├── navState.ts                 # 改：拿掉 resume
│   └── resume.ts                   # 沿用（sortWork 等）
└── e2e/AboutVariant.vue            # 刪除（2026-12-31，research R8）
assets/css/base.css                 # 改：區塊 scroll-margin-top（FR-11）
assets/css/tokens.css               # 改：刪 @custom-variant wide；若沒有導覽列高度變數則新增（同步 Figma Variables，憲章 IV）
modules/
├── site-data.ts                    # 改：validateResume 拒絕 years、title
└── e2e-fixtures.ts                 # 改：about variants
data/resume.yml                     # 改：刪 years、title
content/{zh,en}/about.md            # 改：故事只寫動機與意義（Hannah 提供）
locales/zh-TW.json、en.json         # 改：刪 resume.*、nav.resume、home.intro.resume、about.now.*；加 about.work.*、about.community.*
tests/
├── e2e/003-about.spec.ts           # 改
├── e2e/006-resume.spec.ts          # 刪除
├── e2e/001-site-shell.spec.ts、007-i18n.spec.ts、a11y.spec.ts   # 改：拿掉 /resume
├── fixtures/data/resume.yml        # 改
└── unit/siteData.test.ts、useNavState.test.ts、lastUpdated.test.ts、about.test.ts   # 改
docs/tech-spec.md                   # 改：頁面清單、目錄樹
```

**Structure Decision**: 延續 001／002 的單一 Nuxt 4 專案與 `app/` 目錄：
- **資料**：`data/*.yml` 沿用「site-data 模組 + 虛擬模組」。
- **Markdown 內容**：front matter 用 `schemas/content.ts` 的 zod schema，同一份給 Nuxt Content 定義欄位，也給 content-validate 模組在建置時檢查。
- **跨頁共用的元件**：ProjectCard 放在 `app/components/`，005 直接使用。

## 實作順序（給 /speckit-tasks）

1. **資料層**：`validateResume` 拒絕 `years`、`title`；正式與 fixture 的 `resume.yml` 刪欄位、補 community 變體；Vitest。
2. **搬經歷**：`about.vue` 加工作經歷（003-AC3）、社群與證照（AC12）；時間軸改 `md:`；locales 改名。
3. **刪東西**：近況、最新文章、「經歷 →」（AC1、AC14）；`resume.vue`、導覽 `resume`、NowList、`formatNowMonth`、`wide`、`/__e2e/about/now-*`（AC13）。
4. **其他功能的測試**：001、007、a11y、lastUpdated、useNavState；刪 006 E2E。
5. **收尾**：contentSources、axe、LHCI、quickstart、tech-spec。服務視窗等 002 完成後跑 003-AC4。

## Complexity Tracking

沒有違反憲章的項目。下列是比最簡單做法多出的部分，理由如下：

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| content-validate 模組（R5） | spec 要求 `about.md`、作品格式錯誤時建置失敗；Nuxt Content 遇到錯誤只會警告並略過檔案 | 只靠 collection schema：壞掉的檔案會靜悄悄消失，例如精選作品少一個也不會有人發現 |
| `resume.yml` 檔名不改 | 經歷併入後只有 003 用，叫 `about` 相關名稱比較直觀 | 改名要動 site-data、虛擬模組 `#resume`、fixture、測試與 007 的錯誤訊息例子，收益只有名稱好看 |
| 003 先建作品 collection 與 ProjectCard（R4） | 精選作品（FR-4）需要作品資料，而 005 還沒做 | 等 005 做完再做 003：MVP 順序會卡住；在 003 寫一份臨時格式：005 時還要再改一次 |
