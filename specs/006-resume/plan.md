# 實作計畫：006 經歷

> **已被 003 取代（2026-12-30）**，見 [006 spec](spec.md) 開頭說明。

**Branch**: `006-resume` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

**Input**：`specs/006-resume/spec.md`

## 摘要

把 001 留下的暫時頁面 `/resume` 換成正式的經歷頁，由上而下：標題列（姓名、期望職位、年資）→ 工作經歷（時間軸）→ 內外部演講 → 寫作 → 志工經歷 → 證照。

技術做法：
- **資料**：全部放在 `data/resume.yml`，擴充 site-data 模組的 `validateResume()`，寫錯時建置失敗（R1）。
- **列印**：招募方要紙本時用瀏覽器列印，所以在 `base.css` 加全站的 `@media print`：隱藏 header、footer 與 `[data-print-hide]`，改用淺色配色（R2）。008 的 Cookie 橫幅只要加上這個屬性。
- **寫作、內外部演講**：直接重用 003 的 `WritingList`／`useWriting()` 與 `TalkList`／`useTalks()`。
- **不新增元件**：標題列、工作經歷、證照、志工經歷只有經歷頁用，直接寫在 `pages/resume.vue`；整頁是靜態 HTML，沒有互動、沒有自訂事件（R4）。

## 技術背景

**語言／版本**：TypeScript 5（strict），Node 24，pnpm 12（同 001～005）

**主要依賴**：沿用現有：Nuxt 4.7、@nuxt/content 3.17、@nuxtjs/i18n 10.8、Tailwind CSS 4.3、yaml 2.9。**不新增套件**。

**資料來源**：無後端。建置時讀 `data/resume.yml`、`data/talks.yml`、`data/profile.yml`（姓名）。

**測試**：
- Vitest：`app/utils/resume.ts` 的排序、年月格式；`validateResume` 的新欄位。
- Playwright：006-AC1、AC2、AC4、AC5、AC6（`tests/e2e/006-resume.spec.ts`），用 `E2E_FIXTURES=1` 的測試資料。
- axe（深淺兩色）、Lighthouse CI（`/resume`、`/en/resume`）。

**目標平台**：靜態網站（`nuxt generate`）→ Cloudflare Workers 靜態資源

**專案類型**：靜態網站（單一 Nuxt 專案，無後端）

**效能目標**：Lighthouse 手機四項 ≥ 95；LCP ≤ 2.5 s（H1）；CLS ≤ 0.1。LHCI 的 153,600 bytes JS 斷言同樣套用。

**限制**：
- 只用 tokens（列印配色也是）；文案放在 `locales/`。
- 新增經歷只改 `resume.yml`，不改頁面程式。
- 只用鍵盤要能從首頁進到經歷頁、走過所有連結（006-AC4）。
- 網站上不能有任何履歷 PDF（FR-9）。

**規模**：1 個頁面（中英兩版）；不新增元件；1 個 utils 檔；驗收標準 5 條（AC1、AC2、AC4～AC6）。

## 憲章檢查

*關卡：Phase 0 研究前必須通過；Phase 1 設計後再檢查一次。*

| 原則 | 檢查 | 結果 |
|---|---|---|
| 1. 網站定位 | 不放下載按鈕、數字亮點或價格；經歷頁不是首頁主角 | ✅ |
| I. 規格優先 | spec 已 clarify（Session 2026-12-11、2026-12-22），003 的寫作說明已同步；沒有待確認事項。空區塊規則是 plan 補上的（R5），已標出；PRD、008、tech-spec 的 PDF 與 `resume_download` 已一併移除 | ✅ |
| II. 無障礙 | 單一 H1、各區塊 `aria-labelledby`、標題層級不跳號；年月用 `<time>`；外部連結有「在新分頁開啟」提示；axe 深淺兩色 | ✅ |
| III. 效能 | 沒有新依賴、沒有圖片、沒有互動。用 LHCI 實測 | ✅（需實測） |
| IV. 設計系統 | 頁面與列印樣式只用 tokens；不新增 token | ✅ |
| V. 測試 | 006 現有的 5 條驗收標準都有 Playwright 測試；純函式用 Vitest；資料格式錯誤時建置失敗，不會部署 | ✅ |
| VI. 內容與程式分離 | 經歷在 `resume.yml`；文案在 `locales/` | ✅ |
| VII. 隱私與保密 | 不公開 PDF 履歷（減少個資外流）；沒有自訂事件；工作經歷內容要避開內部系統名稱（quickstart 上線前檢查）；不公開電話、住址 | ✅ |
| VIII. 簡單優先 | 不新增套件、沒有後端；寫作、演講重用 003；不做獨立列印頁 | ✅ |
| 技術基準 | 全部在憲章第 3 節範圍內 | ✅ |

**設計後重新檢查**：data-model 與 contracts 沒有引入後端、Cookie、新套件或事件。資料由 site-data 在建置時驗證。不新增 E2E 測試頁。結果同上：通過。

## 專案結構

### 文件（本功能）

```text
specs/006-resume/
├── spec.md
├── plan.md              # 本文件
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── ui-contract.md   # Phase 1：頁面區塊、元件介面、列印、locales
└── tasks.md             # Phase 2（/speckit-tasks 產生）
```

### 原始碼（專案根目錄）

```text
app/
├── pages/resume.vue                # 改：取代暫時頁面；標題列、工作經歷、證照、志工經歷都寫在這裡
├── components/
│   ├── WritingList.vue             # 不改，重用（FR-4）
│   └── TalkList.vue                # 不改，重用（FR-4a）
└── utils/resume.ts                 # 新：formatYearMonth、sort*
modules/site-data.ts                # 改：Resume 型別、validateResume 新欄位
assets/css/base.css                 # 改：@media print（FR-6）
data/resume.yml                     # 改：加 title、work、certifications、volunteer（佔位）
data/experience.yml                 # 刪除（空檔）
locales/zh-TW.json、en.json         # 改：加 resume.*
lighthouserc.json                   # 改：加 /en/resume
tests/
├── e2e/006-resume.spec.ts          # 新
├── e2e/a11y.spec.ts                # 改：加 /resume
├── fixtures/data/resume.yml        # 改：加 006 欄位
└── unit/resume.test.ts、siteData.test.ts
docs/tech-spec.md                   # 改：第 2 節 resume.yml 說明
```

**結構決定**：延續 001～005 的單一 Nuxt 4 專案與 `app/` 目錄。資料走「site-data 模組 + 虛擬模組 `#resume`」，和 003 共用同一個入口。

## 實作順序（給 /speckit-tasks）

1. **資料層**：`Resume` 型別與 `validateResume` 新欄位；`app/utils/resume.ts`；Vitest；`resume.yml` 佔位內容；fixtures；刪 `experience.yml`。
2. **標題列**：locales，附 006-AC5。
3. **各區塊**：工作經歷（AC1）→ 內外部演講、寫作（重用）→ 志工經歷 → 證照 → 頁面順序（AC6）、鍵盤路徑（AC4）。
4. **列印**：`@media print`（AC2）。
5. **收尾**：axe、LHCI、quickstart 人工檢查、tech-spec。

## 複雜度紀錄

沒有違反憲章的項目。下列是比最簡單做法多出的部分，理由如下：

| 項目 | 為什麼需要 | 更簡單的做法為什麼不行 |
|---|---|---|
| 列印時改用淺色配色（R2） | 預設是深色主題，直接列印的文字會是淺色，在白紙上幾乎看不到；不提供 PDF 後，列印是招募方取得紙本的唯一方式 | 只隱藏 header、footer：印出來的內容幾乎看不到 |
