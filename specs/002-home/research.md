# 002 首頁：Research

Phase 0 的研究結果。每一項都寫「決定、理由、考慮過的其他做法」。版本號為 2026-12-15 查詢 npm 的最新穩定版。沿用 001 的專案骨架與決定（[001 research](../001-site-shell/research.md)），這裡只寫 002 新增的部分。

## R1. `data/*.yml` 的讀取與驗證

- **決定**：新增本地模組 `modules/site-data.ts`，做法與 001 的 `modules/profile-schema.ts` 相同：建置時讀 `data/now.yml`、`data/services.yml`、`data/travel.yml`、`data/tags.yml`，驗證格式，不符合就建置失敗並指出檔案與欄位；通過後以虛擬模組 `#now`、`#services`、`#travel`、`#tags` 提供給 app。驗證規則見 [data-model.md](data-model.md)。
- **E2E 資料覆寫**：環境變數 `E2E_FIXTURES=1` 時，`now.yml` 改讀 `tests/fixtures/data/now.yml`（見 R8）。其他資料檔用正式資料，因為 002-AC6～AC8、AC13 驗的就是正式的卡片內容與網址。
- **理由**：資料量小，建置時打包最簡單；和 001 的 Profile 一致，錯誤訊息也在同一個地方。003 的服務卡片直接共用。
- **考慮過**：Nuxt Content 的 data collection（`type: 'data'`）：可以用 schema 驗證，但每次讀取都經過 `queryCollection`，資料量這麼小不值得；而且建置時錯誤訊息不容易指出是哪一筆。

## R2. 最新文章：Nuxt Content collections

- **決定**：002 先在 `content.config.ts` 定義兩個 page collection：`blog_zh`（`zh/blog/*.md`）與 `blog_en`（`en/blog/*.md`），schema 只放 004 FR-11 的 front matter 欄位（`title`、`description`、`date`、`tags`、`draft`、`external`）。首頁用 `queryCollection('blog_<lang>')` 加 `.where('draft', '=', false)`、`.order('date', 'DESC')`、`.limit(3)`、`.select(...)` 取最多 3 篇。
  - 外部文章（`external`）一起列出，標示「外部」並在新分頁開啟（004 FR-4、004-AC4 的首頁部分）。
  - 004 會在同一個 `content.config.ts` 擴充，不另外定義。
  - `tags` 顯示名稱查 `#tags`（`data/tags.yml`）；`id` 不在清單時的建置失敗屬於 004 FR-14（004-AC9），002 先顯示原始 `id`，不擋建置。
- **理由**：中英文分兩個 collection 是 Nuxt Content 3 官方建議的多語系做法，查詢時只需要依語系換名稱；`.select()` 只取列表需要的欄位，`_payload.json` 比較小。SSG 時首頁的 `useAsyncData` 結果在建置時寫進 payload，瀏覽器不需要下載 SQLite WASM 查詢。
- **考慮過**：一個 `blog` collection 加 `locale` 欄位：要從路徑推語系，每次查詢多一個條件，沒有好處。等 004 再定義 collection：首頁就沒有資料可以測 002-AC9、AC10。
- **實測（2026-12-15，T049）**：US1＋US2 完成後 `/` JS 為 135,479 bytes（US1 前 126,328），在預算內，不需要改用 server-only 元件。`date` 用 `z.date()`（front matter 的 YAML 日期會解析成 Date），存成 ISO 字串。
- **原本待實作時確認**：`/` 的 JS 預算（R7）。如果 `queryCollection` 的 client 端程式碼讓首頁超標，改成 `server-only` 元件或在建置時產生 `#latest-posts` 虛擬模組。

## R3. 狀態泡泡（FR-4～8、002-AC3、AC4、AC11、AC12）

- **決定**：
  - **選取**：純函式 `pickNowItems(items)`（`app/utils/now.ts`）：每個 `type` 取 `updatedAt` 最新一筆（日期相同時取檔案中較前面的那筆），依 `reading → travel → learning` 排序，沒有資料的類別跳過。
  - **呈現**：`StatusBubble.vue` 自己寫（tech-spec 第 6 節：狀態泡泡不用 Reka UI）。靜態 HTML 輸出第一筆；hydration 後以 `setInterval(4000)` 換下一筆。
  - **暫停**：`mouseenter`／`focusin` 暫停，`mouseleave`／`focusout` 繼續。泡泡本身加 `tabindex="0"`，讓鍵盤使用者也能用焦點暫停。
  - **減少動態**：`matchMedia('(prefers-reduced-motion: reduce)')` 成立時不啟動計時器，停在第一筆；設定在瀏覽中改變時也跟著停止／恢復。
  - **0 筆／1 筆**：0 筆不輸出泡泡（漸層框仍在，框屬於 `HomeIntro` 的大頭照）；1 筆不啟動計時器。
  - **無障礙**：文字所在的元素 `aria-live="polite"`、`aria-atomic="true"`；前綴 emoji 包在 `aria-hidden="true"` 裡，螢幕閱讀器只讀文字（例如「在讀《原子習慣》」）。
  - **CLS**：泡泡用 `position: absolute` 固定左上角位置，高度固定為一行（實作時改為單行，超過寬度以 `…` 截斷，完整文字仍在 DOM 中供螢幕閱讀器朗讀；data-model 也限制文字長度）；換字時只改透明度（`opacity` 過場，減少動態時沒有過場）。這樣換字不會造成其他元素位移。
- **理由**：計時、暫停、減少動態都是十幾行的邏輯，不需要輪播套件。選取規則抽成純函式，Vitest 可以測完所有邊界情況，E2E 只測驗收情境。
- **⚠️ 無障礙風險（WCAG 2.2.2 暫停、停止、隱藏）**：自動更新、無限輪播的內容需要「暫停或停止的機制」。spec 規定的是「滑鼠移入或取得焦點時暫停」，W3C 的充分技術（G186）是一個明確的暫停按鈕；只靠 hover／focus 暫停在稽核時可能被認定不足。另外 `aria-live="polite"` 每 4 秒朗讀一次，對螢幕閱讀器使用者可能干擾。
  - plan 照 spec 實作，並加 `tabindex="0"` 讓鍵盤可以暫停。
  - **決定（2026-12-15，Hannah）**：維持 spec 現狀（只靠 hover／focus 暫停），接受這個稽核風險；考慮過的「暫停按鈕」「輪播一輪後停住」都不採用。
- **考慮過**：CSS 動畫輪播（不用 JS）：無法依 hover／focus 暫停後從同一筆繼續，也無法讓 `aria-live` 正確播報。

## R4. 服務卡片（FR-10～14、002-AC6～8、AC13；2026-12-30 改為開視窗，見 R10）

- **決定**：
  - `ServiceCard.vue`：整張卡片是一個連結（`<a>`），內含圖示、`<h3>` 名稱、說明。
    - `action: mailto` → `href = useMailto()(title[lang])`，主旨用目前語系的名稱。
    - `action: url` → 使用 001 的 `ExternalLink`（`target="_blank" rel="noopener"`），並加螢幕閱讀器文字「（在新分頁開啟）」。
  - 點擊：mailto 卡片 `track('email_click', { source: 'service_card', topic: id })`；職涯諮詢 `track('career_form_click', { source: 'home' })`。`source` 由使用的頁面傳入（首頁 `home`，003 為 `about`）。
  - 圖示：`icon` 是一組固定名稱（見 data-model），對應 `public/icons/services.svg` 的 `<symbol>`，用 `<svg><use href="/icons/services.svg#…">` 顯示，`aria-hidden="true"`，顏色用 `currentColor`（跟著 tokens 的文字色）。
  - 排版：Tailwind grid，手機 1 欄、`md`（768 px）2 欄、`lg`（1024 px）3 欄。
- **理由**：卡片只有一個動作，整張做成連結點擊範圍最大，螢幕閱讀器也只會讀到一個連結。圖示用 SVG sprite 不佔 JS 預算，也不用引入圖示套件。
- **考慮過**：`<button>` 加 `window.location = mailto`：失去連結語意，也無法右鍵複製。圖示套件（例如 `@nuxt/icon`）：6 個圖示不值得。

## R5. 旅行地圖（建置時產生；顯示在 009 旅行足跡頁）

- **決定**：
  - **N**：純函式 `countVisited(travel)`（`app/utils/travel.ts`）：不重複的 `code` 數量，排除 `TW`（009 FR-1）。
  - **代碼驗證**：建置時用 `i18n-iso-countries` 7.14 的 `isValid()` 檢查每個 `code` 是不是 ISO 3166-1 alpha-2，不是就建置失敗。只在建置時使用，不進瀏覽器。
  - **地圖**：建置時產生靜態 SVG，瀏覽器端零 JS。
    - 本地模組 `modules/travel-map.ts` 用 `d3-geo` 3.1（`geoEqualEarth`）、`topojson-client` 3.1、`world-atlas` 2.0（`countries-110m.json`）畫出世界地圖；去過的國家、台灣、沒去過的國家分別上色，新加坡、香港、澳門等在 110m 圖上太小或沒有的地區以圓點標示（009 FR-2）。
    - 顏色從 `assets/css/tokens.css` 讀 `--color-map-visited`、`--color-map-home`、`--color-map-unvisited`、`--color-map-stroke`，深色、淺色各產生一份：`travel-map-dark.svg`、`travel-map-light.svg`（不寫死色碼，憲章 IV）。
    - 頁面放兩個 `<img width height>`，以 `[data-theme]` 切換 `display: none`；隱藏的那張不會下載。
    - 座標四捨五入到小數點後一位、輸出寬度約 640 px，單檔目標 ≤ 40 KB（gzip 後約 15 KB）。
- **理由**：建置時產生代表新增旅行只改 `travel.yml`（009 FR-6、憲章 VI），瀏覽器也不必載入 d3。`<img>` 不會把路徑字串打包進 JS。
- **考慮過**：
  - 手繪或匯出一張固定圖片：每次去新國家都要重畫，違反憲章 VI。
  - 行內 SVG：可以直接用 CSS 變數上色，但路徑資料會進 HTML 與 Vue 的 render 函式（JS 預算已經很緊，見 R7）。
  - CSS `mask-image` 分層上色：可以用 tokens 變數，但三層遮罩比較難懂，也比較難測。

## R6. 自我介紹區（FR-1～3、002-AC1、AC2）

- **決定**：
  - 大頭照：`<img>` 寬高固定（96 px，`lg` 以上 128 px），`fetchpriority="high"`、不延遲載入（在第一個畫面內，可能是 LCP 元素）；`public/images/avatar.avif` + `avatar.webp`，用 `<picture>` 提供。`alt` 為姓名（Profile.name）。
  - **佔位圖**：正式照片由 Hannah 之後提供。實作時先放同尺寸（256 × 256，2 倍解析度）的佔位圖，檔名與格式和正式照片相同，換照片時只替換檔案、不改程式或資料。正式照片要先壓縮（AVIF 目標 ≤ 20 KB），換上後重跑 Lighthouse 確認 LCP。
  - 漸層框：`--color-accent` 到 `--color-warm` 的 `conic-gradient`（只用 tokens）。
  - H1 用 Profile.intro（一句第一人稱介紹），補充說明用新欄位 Profile.bio（見 data-model）。
  - 「關於我 →」用 `NuxtLinkLocale` 連到 `/about`（R16）；「聯絡 →」是 `<a href="#contact">`。平滑捲動由 `base.css` 的 `html { scroll-behavior: smooth }` 處理，只在 `prefers-reduced-motion: no-preference` 時開啟。
  - 375 × 667 px 第一個畫面的高度預算：導覽列 64 + 泡泡 48 + 大頭照 96 + H1（`--text-display` 32 px × 1.2，最多 3 行）約 116 + 補充說明（16 px × 1.75，最多 4 行）約 112 + 連結 28 + 間距約 120 ≈ 584 px。補充說明在 data-model 限制長度（中文 ≤ 60 字、英文 ≤ 200 字元）。
- **理由**：002-AC1 的高度是硬限制，要先算好再寫樣式；文字長度靠資料驗證保證。
- **考慮過**：`@nuxt/image`：不在憲章技術基準，一張大頭照手動準備兩種格式就好。

## R7. 首頁 JS 預算（憲章 III：≤ 150 KB gzip）

- **現況**：001 結束時首頁 JS 已經用掉 150,417 / 153,600 bytes（約 98%，見 001 research R11）。002 至少會加上首頁 page chunk、`StatusBubble`、`queryCollection` 的 client 端程式碼。
- **實測（2026-12-15）**：
  - T002 基準：`/` JS 傳輸 150,451 bytes。
  - T003 `LazyMobileMenu`、`LazyLocaleSwitcher` 加 `hydrate-on-interaction` 後：126,328 bytes（−24,123）。001 的 E2E 全部通過。
  - T004 入口 chunk 沒有 vue-i18n 的 message compiler（只有 Vue 的 `compilerOptions` 字串），不需調整。
  - T005 剩餘約 27 KB，不需要走備案。
  - T067 002 全部完成後（正式資料）：`/`、`/en` 136,937 bytes；7 頁 Lighthouse 效能／無障礙／SEO 1.0、最佳做法 0.96，LCP 0.76–0.91 s，CLS 0。
- **決定**：002 的第一個實作任務是先騰出空間，再做首頁內容：
  1. `MobileMenu`、`LocaleSwitcher` 改成 `Lazy` 元件，加 `hydrate-on-interaction`（Nuxt 4 的延遲 hydration），Reka UI 的 Dialog、DropdownMenu 與 floating-ui 移出入口 chunk。
  2. 確認 vue-i18n 只打包 runtime（翻譯已預先編譯）。
  3. 最新文章只有連結，不需要額外的 client 元件（服務卡片 2026-12-30 改成開視窗，見 R11）；`StatusBubble` 是首頁唯一有狀態的元件。
  4. 每做完一個區塊跑一次 `pnpm lhci`，看 `resource-summary:script:size`。
- **理由**：不先處理，加上任何首頁內容都會讓 Lighthouse CI 失敗，部署會被擋下。
- **備案**：如果 1～2 做完仍然超標，`LocaleSwitcher` 改成兩個普通連結（不用 DropdownMenu），這需要改 001 spec 與 tech-spec 第 6 節。

## R8. 測試策略（憲章 V）

- **決定**：
  - **Vitest**：`pickNowItems`（同類多筆、日期相同、缺類別、0 筆）、`countVisited`（台灣不計、重複代碼、HK／MO 各算一個）、`site-data` 驗證函式（每條規則一個案例）、服務卡片 href 產生（中英文主旨編碼）。
  - **Playwright**：每條 002-AC 一個測試，名稱以驗收編號開頭（檔案 `tests/e2e/002-home.spec.ts`）。
    - E2E 建置加 `E2E_FIXTURES=1`：`now.yml` 改讀 `tests/fixtures/data/now.yml`（reading 兩筆、travel、learning 各一筆，涵蓋 AC3、AC11）；`blog_zh`、`blog_en` 的來源改成 `tests/fixtures/content/`（中文 4 篇含 1 篇外部、另有 1 篇 draft；英文 2 篇，涵蓋 AC9、AC10 前半）。
    - **互相衝突的資料情境**（AC10 的 0 篇）沒辦法在同一次建置的首頁同時成立。`E2E_FIXTURES=1` 時，本地模組 `modules/e2e-fixtures.ts` 另外加上 `/__e2e/home/[variant]` 頁面（`posts-empty`；`now-single`、`now-empty` 隨 AC12 作廢於 2026-12-31 刪除），用**同一組首頁元件**搭配不同的資料渲染。正式建置不會有這些頁面（quickstart 有檢查步驟）。
    - 輪播時間用 Playwright 的 `page.clock` 快轉，不真的等 4 秒。
    - 減少動態效果用 `page.emulateMedia({ reducedMotion: 'reduce' })`。
    - 分析事件：`useAnalytics().track()` 在送出前一律觸發 `window` 上的 `hannahtw:track` CustomEvent（`detail: { event, props }`），測試監聽這個事件驗證 FR-13 與 AC13。這不會送出任何資料，008 接上 PostHog 後保留。
  - **CI**：Playwright 的 webServer 用 fixture 建置，所以 `pnpm lhci` 前要先跑一次正式的 `pnpm generate`，讓 Lighthouse 量的是正式資料、也不包含 `__e2e` 頁面（修改 `.github/workflows/ci.yml`）。
- **理由**：驗收標準本身就是在描述不同的資料情境；只靠正式資料無法每條都測到。共用元件 + 測試專用頁面，只需要一次建置。
- **考慮過**：每個情境各建置一次：每次約數分鐘，CI 時間倍增。只用 Vitest 測邊界情況：不符合憲章 V「每條驗收標準都有 Playwright 測試」。

## R9. 新增的套件

| 套件 | 版本 | 類型 | 用途 |
|---|---|---|---|
| `d3-geo` | 3.1.2 | devDependency | 建置時產生地圖（R5） |
| `topojson-client` | 3.1.0 | devDependency | 同上 |
| `world-atlas` | 2.0.2 | devDependency | 同上（只在建置時使用） |
| `i18n-iso-countries` | 7.14.0 | devDependency | 建置時驗證代碼、alpha-2 轉 world-atlas 的數字代碼（R5） |
| `topojson-simplify` | 3.0.3 | devDependency | 實作時新增：簡化 110m 圖形，縮圖從 78 KB 降到約 18 KB（R5 的 ≤ 40 KB 目標） |
| `zod` | 3.25.76 | dependency | 實作時新增：`content.config.ts` 的 collection schema（與 @nuxt/content 3.17 使用的版本相同） |

地圖相關套件都只在建置時使用，不進瀏覽器的 bundle。另外補了對應的 `@types/*`。

**地圖實作補充（T062）**：產出檔放在 `node_modules/.cache/hannahtw/travel-map/`（`.nuxt` 會在建置開始時清空）；`E2E_FIXTURES=1` 時改放 `travel-map-e2e/`，避免跑完 E2E 後，開發中的網站顯示測試資料的地圖。以 `nitro.publicAssets` 掛到 `/images/`；座標取整數、南極洲不畫；尺寸以 `#travel-map` 虛擬模組提供給 `<img width height>`。

---

# 2026-12-30：服務視窗與「關於我 →」

## R10. 卡片從連結改成按鈕

- **決定**：`ServiceCard` 改成 `<button type="button" aria-haspopup="dialog">`，emit `open`；`href`、`ExternalLink`、點擊事件從卡片移到視窗的聯絡按鈕。`app/utils/service.ts` 的 `serviceHref()` 與它的單元測試原封不動，改由 ServiceDialog 呼叫。
- **理由**：卡片的動作從「離開網站」變成「在頁內開視窗」，用按鈕才是正確語意；R4 當初選連結的理由（只有一個動作）已經不成立。
- **考慮過**：卡片維持連結、用 `@click.prevent` 開視窗。螢幕閱讀器會讀成連結卻不跳頁，右鍵複製也會拿到 mailto，反而誤導。

## R11. 視窗的 JS 怎麼不撐爆首頁預算

- **現況**：憲章 III 首頁 JS ≤ 160 KB gzip；2026-12-28 首頁約 151,430 bytes，剩約 5 KB。Reka UI 的 Dialog 已經在 `LazyMobileMenu` 的延遲 chunk 裡（R7）。
- **基準（T071，2026-12-30，E2E 建置）**：`/` 155,643 bytes、`/en` 155,643、`/about` 153,576、`/en/about` 153,016；LHCI 斷言上限 163,840，首頁剩約 8 KB。正式資料建置跑 `pnpm lhci` 會在 `/blog/page/2` 拿到 404（正式文章只有 2 篇），所以量測一律用 `E2E_FIXTURES=1 pnpm generate`。
- **實作後（T088，2026-12-30）**：`/` 153,960 bytes（−1,683）、`/en` 153,960、`/about` 151,925、`/en/about` 151,365；17 個網址的 LHCI 斷言全過。服務區塊改成延遲 hydrate 後，卡片的 `track()`／`serviceHref` 移進延遲載入的視窗，所以首頁反而變小。第一下點卡片就會開視窗（E2E 的 `openServiceDialog` 不等 hydrate 直接點），不需要備案。
- **決定**：
  1. 首頁、關於我都用 `<LazyServicesSection hydrate-on-visible>`：卡片在靜態 HTML 裡就有，捲到服務區塊時才下載並 hydrate，同時預先下載視窗 chunk，點擊時資源已就緒。（2026-12-31 由 `hydrate-on-interaction` 改：互動才 hydrate 會讓第一次點擊等兩段網路，開窗太慢。）
  2. ServicesSection 裡用 `<LazyServiceDialog>`，區塊 hydrate 後（`onMounted`）就渲染（關閉狀態），讓視窗 chunk 在使用者點擊前就下載好；Reka 的 Dialog 程式和手機選單共用同一個 chunk。（2026-12-31 改：原本第一次點擊才渲染。）
  3. 每做完一步跑 `pnpm lhci`，看 `/`、`/about` 的 `resource-summary:script:size`。
- **理由**：初始載入的 JS 應該幾乎不變（服務卡片原本就沒有 client 狀態），新增的程式都在使用者互動之後才下載。
- **備案**：如果 hydrate-on-interaction 在 Safari 上第一下點擊沒有重送，改成 `hydrate-on-visible`（捲到服務區塊時就 hydrate）。

## R12. 沒有 JS 時

- **決定**：接受。卡片是 `<button>`，沒有 JS 時點了沒反應；頁尾 `#contact` 的 Email 不受影響，仍是一般連結，所以還是聯絡得到。
- **理由**：全站本來就依賴 JS 做語系切換、手機選單；為了無 JS 做每張卡片的 fallback 頁面（例如 `/services/<id>`）超出範圍（spec「不在範圍」已排除分享網址）。

## R13. 手機抽屜與桌機對話框的樣式

- **決定**：同一個 `DialogContent`，用 Tailwind 斷點切換：
  - < 768 px：`fixed inset-x-0 bottom-0`、上方圓角、`max-h-[85dvh]`，內容區 `overflow-y-auto`；開啟時由下往上滑入。
  - ≥ 768 px：`fixed` 置中、`max-w-lg`；開啟時淡入。
  - 動畫用 Reka 的 `data-state="open|closed"` 加 `motion-safe:` 前綴，系統開啟減少動態時不動（FR-15）。
  - 焦點陷阱、Esc、點背景關閉、關閉後焦點回到卡片、背景不能捲動，都用 Reka Dialog 的預設行為（憲章 II：不自己寫無障礙行為）。
  - 顏色只用 tokens，背景遮罩沿用 MobileMenu 的 `bg-bg/80`。
- **考慮過**：手機用 Reka 以外的 drawer 套件（例如 vaul-vue）。多一個套件只為了拖曳關閉，不值得（憲章 VIII）。

## R14. `services.yml` 的新欄位與驗證

- **決定**：`modules/site-data.ts` 的 services 驗證加上 `details`（2～5 點、字數上限）與 `proofs`（0～5 點、`url` 須 `https://`），錯誤訊息格式同既有欄位。正式資料先放佔位內容（每張 2 點 details、1 點 proof），fixture 補一張 `proofs` 0 筆的卡片給 002-AC17。
- **理由**：沿用 site-data 模式（R1），新增內容不改元件（憲章 VI）。

## R15. 事件

- **決定**：新增 `service_open`（`source`、`topic`），在 ServiceDialog 開啟時送出；`email_click`、`career_form_click` 改在視窗的聯絡按鈕送出，屬性不變。008 的事件表已同步。聯絡按鈕加 `ph-sensitive`（網址含 Email）。
- **理由**：拆開「看了哪項服務」和「真的聯絡了」，才看得出哪個服務有興趣但沒人聯絡。

## R16. 「Resume →」改「關於我 →」

- **決定**：`HomeIntro.vue` 的連結改成 `NuxtLinkLocale to="/about"`，文案鍵 `home.intro.about`；刪 `home.intro.resume`。文字長度和原本差不多，不影響 R6 的第一個畫面高度預算。
