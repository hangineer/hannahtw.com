# Research: 003 關於我

依 [plan.md](plan.md) 的 Technical Context 整理。每一項都寫：決定、理由、考慮過的其他做法。

## R1. 頁面組成與元件重用

- **決定**：
  - **直接重用 002 的元件**：ServiceCard（含服務視窗）。
  - **改造 002 的元件**：ServicesSection 的標題、副標、「聊聊合作」連結改成 props。
  - **元件**：FeaturedProjects、ProjectCard；頭部、故事、專業技術、工作經歷、內外部演講、寫作、社群與證照寫在 `pages/about.vue`。
- **理由**：spec 寫明「同 002」的部分（FR-8）共用同一份程式，行為才不會分岔。改造只加 props，首頁的輸出不變，002 的 E2E 會驗證。
- **故事的渲染**：故事是 Markdown 內文，用 Nuxt Content 的 `<ContentRenderer>`。會多載入一些 MDC 渲染程式碼，但關於我頁不受首頁的 150 KB 限制，LHCI 的 153,600 bytes 斷言仍會檢查。
- **實測（T052）**：
  - 直接用 `<ContentRenderer>` 時，`/about` 的 JS 是 154,551 bytes，超過 LHCI 的 153,600。
  - 故事是靜態文字，改成 `<LazyContentRenderer hydrate-never>`：伺服器照樣輸出 HTML，但瀏覽器不會接手，所以不會下載 Markdown 渲染程式。
  - 改完後 `/about` 是 142,807 bytes、`/en/about` 是 142,262 bytes。四項分數為效能 100、無障礙 100、最佳做法 96、SEO 100；CLS 為 0 與 0.046。
  - 代價：故事裡如果有站內連結，點擊時會整頁重新載入，不是單頁切換。目前故事沒有連結。
- **考慮過**：
  - 故事寫成 front matter 字串陣列：不用渲染器，但寫作時要處理 YAML 縮排和引號，不符合「只寫 Markdown」的精神。
  - 複製一份首頁元件改給關於我用：兩份程式會分岔。

## R2. 頭部（FR-1、FR-1a、003-AC1、AC11）

- **決定**：
  - **照片**：沿用 `data/profile.yml` 的 `avatar`（現有 256 px，AVIF／WebP），`fetchpriority="high"`，不加漸層框和泡泡（那是首頁專屬的近況提示）。
  - **版面**：`md` 以上照片在左（160 px）、文字在右；手機照片在上（128 px）。下面一條 `<hr>`，再接故事。
  - **H1**：`profile.name`（姓名），不是 `headline`。
  - **一句話身分**：about.md 的 `headline`（例如「軟體工程師，從教育現場走到工程端」），`<p>`；長度同 profile.intro（中文 ≤ 30 字、英文 ≤ 80 字元），由 R5 檢查。
  - **連結列**：依序 GitHub、LinkedIn、Email。
    - GitHub、LinkedIn 來自 `profile.social`（依 `type` 找），用現有的 `ExternalLink`（新分頁、`rel="noopener"`、隱藏的「在新分頁開啟」提示）。
    - Email：`buildMailto(profile.email)`，顯示文字「Email」，點擊送 `track('email_click', { source: 'about' })`。
    - 不放「聯絡 →」（`#contact`）：頭部已經有 Email，頁尾也有。
  - **圖示**：連結只用文字，不加 icon。
- **理由**：
  - 參考網站的頭部是「姓名 + 身分 + 連結」，第一眼就知道是誰、怎麼聯絡。
  - 文字連結和頁尾一致，不用新增圖示 sprite。
- **003-AC1 高度預算（375 × 667）**：導覽 56 + 上邊距 24 + 照片 128 + 間距 20 + H1 一行 41.6 ≈ 270 px，遠小於 667。
- **考慮過**：
  - 用一句介紹當 H1、姓名放小字：和參考網站相反，而且搜尋引擎看到的主標題不是姓名。
  - 在 about.md 另外指定照片（`photo`）：目前沒有第二張照片，先不加。
  - 連結加 GitHub、LinkedIn 圖示：要新增 sprite 與替代文字規則，先不做，之後純粹是樣式調整。

## R3. 最近在做的事（已移除）

2026-12-30 區塊移除，`formatNowMonth` 一起刪掉（R15）。編號保留，避免其他文件引用的 R4 之後全部錯位。

## R4. 精選作品（FR-4）與作品資料

- **決定**：
  - **作品 collection**：003 先照 005 FR-8 定義 `projects_zh`、`projects_en`。網址是 `/projects/<檔名>`，英文版自動加 `/en`。
  - **多加 `coverAlt` 欄位**：`{ 必填字串 }`。005-AC4 要求封面有替代文字，005 FR-8 寫的是「至少包含」，可以加欄位。
  - **`cover` 格式**：和 avatar 一樣，寫不含副檔名的路徑，要同時有 `.avif` 與 `.webp`。
  - **挑選精選作品**：`pickFeatured(projects)` 取 `featured: true` 的作品，依 `order` 由小到大；`order` 相同時依 `period` 開始年月由新到舊（005 FR-1）；最多取 3 個。
  - **ProjectCard**：封面（延遲載入）、名稱（連到詳細頁）、一句說明、技術標籤。
    - **技術標籤在 003 先只顯示文字**：005 FR-9 的「有文章才連到 `/blog?tag=`」需要 004 的標籤篩選頁，會在 005 加上。
  - **佔位詳細頁**：精選作品的連結指向 `/projects/<slug>`。003 加一個佔位詳細頁，避免 fixture 建置時出現 404。這要先把 `pages/projects.vue` 搬到 `pages/projects/index.vue`，否則它會變成詳細頁的外框。
  - **正式資料**：目前沒有作品，所以正式網站的精選作品區塊不會輸出（FR-4：0 個時不輸出）。
- **理由**：先照 005 的格式建，005 開始時資料和卡片都能直接用，不用改兩次。
- **考慮過**：
  - 003 用一份臨時的 `data/featured.yml`：005 時要再搬一次，而且兩邊的資料會不一致。
  - 整張卡片做成一個連結：005 的技術標籤之後要可以點，連結裡不能再放連結，所以只有名稱是連結。

## R5. 建置時的內容檢查（重要發現）

- **實測**：在 `content/zh/blog/` 放一篇 `date: not-a-date` 的文章，然後跑 `pnpm generate`：
  - 結果：exit 0，建置成功。
  - 輸出：`[@nuxt/content] WARN "blog_zh/blog/zz-bad.md" is ignored because parsing is failed.`
  - 結論：**collection schema 只會讓壞掉的檔案被略過，不會讓建置失敗**。
- **影響**：
  - 003 資料段落要求 `about.md` 格式正確，005 FR-8 也要求作品格式錯誤時建置失敗。
  - 002 的 `content.config.ts` 註解寫「格式不對時建置會失敗」，這是錯的，要更正。
  - 004 FR-11、FR-14、AC9 也會遇到同樣的問題。
- **決定**：
  - **新模組 `modules/content-validate.ts`**：建置一開始（模組 setup）自己讀 `content/{zh,en}/about.md` 和 `content/{zh,en}/projects/*.md` 的 front matter（用 `yaml` 套件），再用 zod 檢查。
  - **錯誤訊息**：全部錯誤一次列出，每筆有檔案路徑和欄位，然後丟出錯誤讓建置失敗。寫法和 site-data 模組一樣。
  - **schema 只寫一份**：放在 `schemas/content.ts`，content.config.ts 和這個模組共用。
  - **跑 E2E 時**：`E2E_FIXTURES=1` 時檢查的是 `tests/fixtures/content/`。
  - **之後擴充**：004 再把文章加進這個模組，包括標籤必須在 `data/tags.yml` 裡。
- **額外檢查**：
  - about.md：內文是 2–4 個段落，而且不能有標題，避免多出第二個 H1，也讓 H2 層級維持正確。
  - 作品：`tech` 的每個 id 都要在 `data/tags.yml` 裡（005 FR-9）；`cover` 的兩種圖檔都存在。
- **考慮過**：
  - 在 `content:file:afterParse` hook 丟出錯誤：沒有實測。從警告訊息「ignored because parsing is failed」看，解析流程的錯誤很可能會被同一段程式接住，只變成警告；而且這條路要等 Nuxt Content 解析時才執行，自己讀檔比較單純、可以直接寫單元測試。
  - 建置完成後比對檔案數量：只能知道「少了檔案」，不知道是哪個欄位錯。

## R6. 提供的服務（FR-8）

- **決定**：
  - **用法**：`<ServicesSection source="about" title-key="about.services.title" subtitle-key="about.services.subtitle" :contact-link="false" />`。
  - **首頁**：首頁的用法維持原本的輸出。
  - **事件**：
    - 開視窗送 `service_open`（`source: "about"`）。
    - 視窗的「寫信給我」送 `email_click`，`source` 維持 `service_card`，兩頁一樣，`topic` 是卡片 id；頭部 Email 是 `source: "about"`（R2）。
    - 「填表預約」送 `career_form_click`，`source` 是 `about`。
- **理由**：FR-8 要求「同 002」，事件格式也一樣，分析時才能合併。
- **考慮過**：關於我另外送 `source: about_card`：tech-spec 沒有列這個值，要先改 spec，沒有必要。

## R7. 標題層級與區塊 id

- **決定**：
  - **H1**：只有一個，就是頭部的姓名。
  - **H2**：其他每個主要區塊各一個，用 `<section aria-labelledby>` 標示。
  - **H3**：工作經歷每一筆、精選作品與服務卡片的名稱。
  - **區塊 id 與順序**：

| # | 區塊 | id | 標題 |
|---|---|---|---|
| 1 | 頭部 + 故事 | `about-intro-title` | H1（姓名） |
| 2 | 工作經歷 | `work-title` | H2（每筆 H3） |
| 3 | 專業技術 | `skills-title` | H2 |
| 4 | 精選作品 | `projects-title` | H2（卡片名稱 H3） |
| 5 | 內外部演講 | `talks-title` | H2 |
| 6 | 寫作 | `writing-title` | H2 |
| 7 | 社群與證照 | `community-title` | H2 |
| 8 | 提供的服務 | `services-title` | H2（卡片名稱 H3） |

- **理由**：axe 和螢幕閱讀器依標題層級導覽，不能跳號；E2E 用這些 id 檢查區塊順序（同 002）。

## R8. E2E 測試資料

- **決定**：
  - **作品 fixtures**：放在 `tests/fixtures/content/{zh,en}/projects/`，共 5 個：
    - 4 個 `featured: true`，`order` 為 1、2、2、5，兩個 `order: 2` 的 `period` 不同，用來測依期間排序
    - 1 個非精選
    - 用來測 003-AC5。
  - **服務卡片**：003-AC4 用正式的 `data/services.yml`，測試讀 yml 比對，同 002-AC6 的做法。
  - **專業技術、經歷、寫作、演講、社群與證照**：讀 `tests/fixtures/data/` 的 `skills.yml`、`resume.yml`、`talks.yml`。
  - **建置失敗的情境**：用 Vitest 測 content-validate 與 site-data 的驗證函式，同 002 測 profile 的做法。
- **理由**：同 002 R8，一次建置涵蓋所有情境。

## R9. SEO 與「最後更新」

- **決定**：
  - **title 與 description**：頁面 `<title>` 用 about.md 的 `title`（layout 會加上「· Hannah Wang」），description 用 about.md 的 `description`。標題寫在內容檔裡，改文案不用動程式。
  - **contentSources**：
    - `content/{locale}/about.md`
    - `content/{locale}/projects/`
    - `data/profile.yml`、`skills.yml`、`resume.yml`、`talks.yml`、`services.yml`
  - **Lighthouse**：LHCI 加測 `/en/about`。
- **理由**：同 001 的頁面慣例；頁尾的「最後更新」要反映所有資料來源。

## R10. 專業技術（FR-3、003-AC8）與 `data/skills.yml`

- **決定**：
  - site-data 模組新增 `skills` 來源，虛擬模組 `#skills`，E2E 改讀 `tests/fixtures/data/skills.yml`。
  - 每項 `label: Localized`、`items: (string | Localized)[]`：技術名稱多半中英相同（`Vue 3`），寫字串即可；有中文說明的項目（「SEO 與預渲染」）寫成 `{ zh, en }`。
  - 至少 1 項、不設上限（2026-12-31 由 3～6 項放寬：上限只是篇幅偏好，下限 1 保證區塊不會只有標題），`items` 每項至少 1 個。不符合時建置失敗。
  - 顯示：`<ul>`，每項 `<li><strong>{label}</strong>：{items 以「、」（英文 `, `）連接}</li>`。
- **理由**：參考網站的寫法是「粗體類別：清單」，一份 yml 就能維護，順序就是顯示順序。
- **考慮過**：
  - 用 `data/tags.yml` 自動產生：tags 是文章與作品的分類，沒有「類別」層級，也沒有「SEO 與預渲染」這類描述。
  - 寫在 about.md 內文用 Markdown 清單：內文規則是「2–3 段、沒有標題」，混在一起就無法驗證數量。

## R11. 寫作（FR-6、003-AC9）與 `data/resume.yml` 的 `writing`

- **決定**：
  - site-data 模組的 `resume` 來源，虛擬模組 `#resume`。欄位與驗證見 data-model「Resume」與 R18。
  - `writing` 每筆：`year`（整數）、`title: Localized`、`url`（`https://`）、`note?: Localized`。
  - 排序 `sortWriting`：`year` 由新到舊；同一年維持檔案順序。
  - 0 筆（或沒有 `writing` 欄位）時區塊不輸出。
  - 顯示：`<ul>`，每項 `<li>{year}：<ExternalLink>{title}</ExternalLink>，{note}</li>`（沒有 note 就不加逗號）。
- **理由**：寫作和經歷都是「做過什麼」，放同一份檔案。
- **考慮過**：獨立 `data/writing.yml`：多一個檔案和驗證，沒有好處。

## R12. 內外部演講（FR-5、003-AC10）與 `data/talks.yml`

- **決定**：
  - site-data 模組新增 `talks` 來源，虛擬模組 `#talks`，E2E 讀 fixture。
  - 每筆：`date`（`YYYY-MM-DD`，必須是真實日期）、`event: Localized`、`title: Localized`、`links?: { label: Localized, url: https }[]`。
  - 排序 `sortTalks`：`date` 由新到舊；同一天維持檔案順序。
  - 日期：`<time datetime="2026-06-29">`，文字用 001 的 `formatLastUpdated(date, lang)`（中文 `2026/06/29`、英文 `Jun 29, 2026`）。`datetime` 直接用原字串；`formatLastUpdated` 用台北時區，`YYYY-MM-DD` 當成 UTC 午夜，換算後仍是同一天。
  - 顯示：`<li><time/> {event}：{title}（<ExternalLink>{label}</ExternalLink>、…）</li>`；沒有連結時不輸出括號。
  - 0 筆時區塊不輸出。
- **理由**：日期格式和頁尾「最後更新」相同，重用同一個函式，語系行為一致。
- **考慮過**：放進 `resume.yml`：演講是逐場活動，筆數多、更新頻繁，分開比較好維護。

## R13. 效能預估

- **決定**：新區塊是純文字清單，用 `<ul>` 直接輸出，沒有 client 端狀態；不新增套件。三份資料加起來只有幾 KB，會進入頁面的 payload。
- **實測（T096）**：`/about`、`/en/about` 的 JS 都是 143,415 bytes，低於 153,600；四項分數為效能 100、無障礙 100、最佳做法 96、SEO 100；LCP 0.9 s，CLS 都是 0。
- **無障礙調整**：axe 的 `link-in-text-block` 規則要求文字中的連結不能只靠顏色區分，所以寫作與演講清單裡的連結加了底線。

---

# 2026-12-30：併入經歷頁（006）

## R14. 經歷區塊怎麼搬進來

- **決定**：工作經歷時間軸的 template 從 `pages/resume.vue` 搬到 `pages/about.vue`，不拆元件（只有這頁用）。社群與證照也寫在 `pages/about.vue`。`app/utils/resume.ts` 的 `sortWork`、`sortVolunteer`、`sortCertifications`、`formatYearMonth` 與 `tests/unit/resume.test.ts` 沿用（`formatVolunteerYears` 改成年份區間）。刪除 `pages/resume.vue`。
- **理由**：006 的邏輯已經有單元測試，只換頁面位置；元件只有在跨頁共用、E2E 測試頁重用或延遲 hydrate 時才拆（專案慣例）。
- **其他做法**：時間軸也抽成 `WorkTimeline.vue`。沒有測試頁要重用，不拆。

## R15. 移除「最近在做的事」與「最新文章」

- **決定**：關於我不再用 `NowList`、`formatNowMonth`、`LatestPosts`。
  - `NowList.vue`、`formatNowMonth`（`app/utils/now.ts`）只剩 `app/e2e/AboutVariant.vue` 使用，一起刪掉；`pickNowItems` 首頁泡泡還在用，保留。
  - `LatestPosts`、`useLatestPosts` 首頁還在用，保留。
  - `/__e2e/about/now-*` 測試頁與 fixture 刪除。
- **理由**：不留沒人用的程式碼（憲章 VIII）。

## R16. `/resume` 怎麼消失

- **決定**：刪除頁面即可。`nuxt generate` 不會產生 `/resume`，Cloudflare 回 404 頁。導覽列常數（`app/utils/navState.ts`）拿掉 `resume`；文案鍵的刪除與改名見 data-model「介面文案」。
- **理由**：網站還沒上線，沒有舊連結要接住，不需要轉址。
- **其他做法**：`routeRules` 301 到 `/about#experience`（錨點見 FR-11）。上線前沒有必要。

## R17. 列印與 `wide` variant

- **決定**：
  - 時間軸改用 `md:`，刪除 `tokens.css` 的 `@custom-variant wide`（只有經歷頁用）與時間軸的 `print:break-inside-avoid`。
  - **保留**全站共用的列印規則：`base.css` 的 `[data-print-hide]`（008 FR-6a 的 Cookie 橫幅靠它）與 `tokens.css` 列印時改用淺色配色（文章頁列印也受惠）。`printTokens.test.ts` 保留。
- **理由**：「不保留列印」指的是不提供可列印的履歷；全站列印規則跟經歷無關，拿掉會讓 008 FR-6a 失效。

## R18. `resume.yml` 驗證

- **決定**：`modules/site-data.ts` 的 `validateResume()`：
  - `years`、`title` 出現時報錯：`data/resume.yml years：已移除，請刪除這個欄位`（避免留下沒人看的資料）。
  - `work`、`writing`、`volunteer`、`certifications` 規則不變（沿用 006）。
  - 正式資料 `data/resume.yml` 與 `tests/fixtures/data/resume.yml` 同步刪掉 `years`、`title`；fixture 補一個只有志工、一個志工證照都沒有的變體給 003-AC12。
- **其他做法**：靜默忽略多出來的欄位。會讓人以為改了 `years` 有作用。

## R19. 頁尾「最後更新」

- **決定**：`about.vue` 的 `contentSources` 改成 spec FR-10 的清單：拿掉 `data/now.yml`、`content/{locale}/blog/`，`data/resume.yml` 已在清單中。
- **影響**：001-AC8 的例子改用 `/travel`（001 spec 已改），`tests/e2e/001-site-shell.spec.ts` 與 `tests/unit/lastUpdated.test.ts` 跟著換。

## R20. 測試的搬家

| 檔案 | 處理 |
|---|---|
| `tests/e2e/006-resume.spec.ts` | 刪除；時間軸、志工、證照的測試改寫成 003-AC3、AC12 放進 `003-about.spec.ts` |
| `tests/e2e/003-about.spec.ts` | 刪 AC2、AC6（近況）的舊測試與「經歷 →」檢查；新增 AC3、AC12、AC13、AC14（區塊順序）；AC2、AC6 作廢 |
| `tests/e2e/001-site-shell.spec.ts` | 導覽列四個連結；AC8 換頁 |
| `tests/e2e/007-i18n.spec.ts` | `/resume` 的例子換成 `/about`；hreflang 清單拿掉 `/resume` |
| `tests/e2e/a11y.spec.ts` | 掃描清單拿掉 `/resume` |
| `tests/unit/useNavState.test.ts`、`siteData.test.ts` | 導覽常數、`validateResume` 新規則 |

## R21. 效能

- **預估**：拿掉 NowList 與最新文章，加上時間軸、社群與證照（純 HTML，沒有互動），JS 不增加；服務視窗的 JS 由 002 負責（第一次開啟才載入）。HTML 變大約幾 KB，不影響 LCP（照片與 H1 在最上面）。
- **驗證**：LHCI 跑 `/about`、`/en/about`，四項 ≥ 95。
- **實測（T123，2026-12-31，E2E 建置）**：`/about` 146,413 bytes、`/en/about` 145,853（改版前 151,925／151,365，拿掉 NowList、LatestPosts 後少約 5.5 KB）；Lighthouse 四項 performance 100、accessibility 96、best-practices 96、SEO 100，LHCI 斷言全過。
