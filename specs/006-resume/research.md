# 研究：006 經歷

> **已被 003 取代（2026-12-30）**，見 [006 spec](spec.md) 開頭說明。

依 [plan.md](plan.md) 的「技術背景」整理。每一項都寫：決定、理由、考慮過的其他做法。技術背景裡沒有待釐清的項目，以下是設計時要先定下來的做法。

> 2026-12-22 spec 變更：不提供 PDF 下載。原本的「PDF 檔名與存在檢查」「下載方式與事件」兩項已刪除，以下重新編號。

## R1. 資料放哪裡、怎麼驗證（FR-9）

- **決定**：
  - 經歷頁的資料都放在 `data/resume.yml`，沿用 site-data 模組（`#resume` 虛擬模組）。擴充 `validateResume()`，檢查 006 新增的欄位，格式見 [data-model.md](data-model.md)。
  - `writing` 照舊由同一個函式檢查，003 不受影響。
  - 姓名沿用 `data/profile.yml` 的 `name`（`useProfile()`），不在 `resume.yml` 重複。
  - 刪掉空的 `data/experience.yml`：沒有任何程式或 spec 用到，留著會讓人以為工作經歷寫在那裡。
- **理由**：
  - 002、003 的 `data/*.yml` 都走「建置時驗證 + 虛擬模組」，寫錯時建置失敗，並指出檔案、第幾筆、哪個欄位（憲章 VI）。
  - 姓名只維護一處。
- **考慮過**：
  - 工作經歷、證照、志工各放一個檔案：檔案變多，FR-9 也寫明集中在 `resume.yml`。
  - 用 Nuxt Content 的 data collection：003 已經決定 `data/*.yml` 走 site-data，混用兩套會讓人困惑。

## R2. 列印樣式（FR-6、006-AC2）

- **決定**：在 `assets/css/base.css` 加 `@media print`：
  - 隱藏所有標了 `data-print-hide` 的元素：layout 的 `<header>`、`<footer>`、跳到主要內容連結，以及 008 之後做的 Cookie 橫幅。
  - **改用淺色主題的配色**：`tokens.css` 的淺色值是直接寫色碼，沒辦法用 `var()` 引用，所以在 `tokens.css` 的淺色區塊後面加一個 `@media print` 區塊，內容和淺色相同；`tests/unit/printTokens.test.ts` 比對兩邊，避免只改一邊。色碼仍然只在 tokens.css（憲章 IV）。
  - 每筆經歷 `break-inside: avoid`，不會在一筆中間換頁。
  - 外部連結不另外印出網址。
- **理由**：
  - 網站不提供 PDF，列印（或瀏覽器「另存為 PDF」）是招募方取得紙本的唯一方式，所以列印版面要好看。
  - 用全站的 CSS 規則，008 的 Cookie 橫幅只要加上 `data-print-hide` 就會被隱藏，不用改 006。
- **測試**：`page.emulateMedia({ media: "print" })` 之後檢查 header、footer 不可見，而且 `document.documentElement.scrollWidth <= clientWidth`（沒有橫向溢出，也就是「版面無破版」）。人工再用瀏覽器列印預覽看一次。
- **考慮過**：
  - 做一個獨立的列印頁：多一個頁面要維護，內容也可能和經歷頁不一致。
  - 只隱藏 header、footer，不換配色：深色主題的淺色字印在白紙上幾乎看不到。

## R3. 年月顯示與排序（FR-3、FR-5、FR-5a、006-AC1）

- **決定**：在 `app/utils/resume.ts` 寫純函式：
  - `formatYearMonth("2023-04", lang)`：中文 `2023/04`、英文 `Apr 2023`。沒有 `end` 時顯示「至今」／「Present」（locales）。
  - `sortWork`：依 `start` 新到舊排列；`start` 相同時，沒有 `end`（目前在職）的排前面。
  - `sortCertifications`：依 `date` 新到舊排列。
  - `sortVolunteer`：依 `years` 裡最大的年份新到舊排列；同一筆的 `years` 顯示時由大到小，用「、」／「, 」分隔。
  - 起訖之間用「–」（en dash），中英相同。
- **理由**：
  - 資料可以照任何順序寫，畫面一定是新到舊。
  - 日期格式和 003 演講的 `2026/06/29` 一致：中文用斜線，英文用月份縮寫。
- **考慮過**：依檔案順序顯示：寫錯順序也不會被發現，006-AC1 會不穩定。

## R4. 頁面組成與 hydrate（憲章 III）

- **決定**：
  - 不新增元件：標題列、工作經歷、證照、志工經歷只有經歷頁用，直接寫在 `pages/resume.vue`，資料直接 `import resume from "#resume"`，排序用 `app/utils/resume.ts`。`app/components/` 只放跨頁共用的元件。
  - 寫作、內外部演講直接重用 003 的 `WritingList`／`useWriting()`（FR-4）與 `TalkList`／`useTalks()`（FR-4a），不另寫一份。
  - 整頁沒有互動，都是靜態 HTML，維持一般 hydrate，JS 用 LHCI 實測。
  - `contentSources` 改成 `["data/resume.yml", "data/talks.yml"]`：演講也是經歷頁的內容。001-AC8 的 fixture 沒有 `talks.yml`，日期仍是 `resume.yml` 的 2026/12/01，不用改。
- **理由**：
  - 只有一個地方用的程式拆成元件，只是多了檔案和 props，不會比較好維護。之後真的有其他頁要用，再抽成元件。
  - 排序和年月格式放在 utils，是為了用 Vitest 單獨測試，不是為了共用。
  - 頁面沒有重量級依賴，JS 主要是全站共用的部分。
- **考慮過**：每個區塊各拆成一個元件（原本的做法）：沒有共用需求，拆了只會讓檔案變多。

## R5. 空區塊與必填（邊界情況）

- **決定**：
  - 工作經歷至少 1 筆，0 筆時建置失敗：這是經歷頁的主體。
  - 寫作、內外部演講 0 筆時不輸出（spec FR-4、FR-4a，同 003）。
  - 證照、志工經歷可以是 0 筆，0 筆時那個區塊不輸出，同 003 的寫作、演講。

## R6. 測試資料與 E2E（憲章 V）

- **決定**：
  - `tests/fixtures/data/resume.yml` 保留現有的 `writing`（003-AC9 用的 3 筆）；演講沿用現有的 `tests/fixtures/data/talks.yml`，補上 006 的欄位：`years: 6`、`title`、3 筆工作經歷（檔案順序故意打亂，其中 1 筆沒有 `end`）、2 張證照、2 筆志工經歷。
  - `tests/e2e/006-resume.spec.ts` 測 006-AC1、AC2、AC4、AC5、AC6，測試名稱都標驗收編號（AC3 已從 spec 移除）。
  - Vitest：`tests/unit/resume.test.ts` 測 R3 的函式；`siteData.test.ts` 加 `validateResume` 的新欄位錯誤情境。
  - LHCI 加 `/en/resume`（`/resume` 已經在清單裡）；axe 掃描加 `/resume`（深淺兩色）。
  - 不需要 `/__e2e/resume/*` 測試頁：空區塊不在驗收標準裡，由 Vitest 測即可。

## R7. 正式內容

- **決定**：
  - `data/resume.yml` 先放佔位內容，標上「待 Hannah 提供」，同 003 的做法。
  - 工作經歷的成果要遵守憲章 VII：不寫公司內部系統名稱、架構細節、數據或程式碼。
