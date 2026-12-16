# Research: 003 關於我

依 [plan.md](plan.md) 的 Technical Context 整理。每一項都寫：決定、理由、考慮過的其他做法。

## R1. 頁面組成與元件重用

- **決定**：
  - **直接重用 002 的元件**：LatestPosts、PostListItem、ServiceCard，以及 `pickNowItems`。
  - **改造 002 的元件**：ServicesSection 的標題、副標、「聊聊合作」連結改成 props。
  - **抽出共用查詢**：首頁的「最新 3 篇文章」查詢抽成 `useLatestPosts()`，兩頁共用。
  - **新元件**：AboutIntro、NowList、SkillList、FeaturedProjects、ProjectCard、WritingList、TalkList。
- **理由**：spec 寫明「同 002」的部分（FR-3、FR-9）共用同一份程式，行為才不會分岔。改造只加 props，首頁的輸出不變，002 的 E2E 會驗證。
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
  - **照片**：沿用 `data/profile.yml` 的 `avatar`（現有 256 px，AVIF／WebP），`fetchpriority="high"`，不加漸層框和泡泡（漸層框是首頁的近況提示，關於我頁已經有完整的「最近在做的事」區塊）。
  - **版面**：`md` 以上照片在左（160 px）、文字在右；手機照片在上（128 px）。下面一條 `<hr>`，再接故事。
  - **H1**：`profile.name`（姓名），不是 `headline`。
  - **一句話身分**：about.md 的 `headline`（例如「前端工程師，從教育現場走到工程端」），`<p>`；長度同 profile.intro（中文 ≤ 30 字、英文 ≤ 80 字元），由 R5 檢查。
  - **連結列**：依序 GitHub、LinkedIn、Email、「經歷 →」。
    - GitHub、LinkedIn 來自 `profile.social`（依 `type` 找），用現有的 `ExternalLink`（新分頁、`rel="noopener"`、隱藏的「在新分頁開啟」提示）。
    - Email：`buildMailto(profile.email)`，顯示文字「Email」，點擊送 `track('email_click', { source: 'about' })`。
    - 「經歷 →」：`NuxtLinkLocale to="/resume"`。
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

## R3. 最近在做的事（FR-2）

- **決定**：
  - **挑選**：用 `pickNowItems()`，規則和首頁一致。
  - **每行內容**：`emoji + 文案 + 月份`。文案沿用首頁泡泡的句子（「在讀《原子習慣》」），文案鍵從 `home.now.*` 搬到共用的 `now.*`。
  - **月份**：用新函式 `formatNowMonth(date, locale)`：
    - 中文 `${年} 年 ${月} 月`：`Intl` 的 zh-TW 輸出是「2026年12月」，沒有空格，不符合 spec，所以自己組。
    - 英文用 `Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' })` →「Dec 2026」。
    - 一律用 UTC，因為 YAML 的日期讀進來是 UTC 午夜；用本地時區時，月初的日期在美洲時區會變成上個月。
  - **HTML**：每行 `<li>`，月份包在 `<time datetime="2026-12">`；emoji `aria-hidden`。
- **理由**：spec 寫的「正在讀／最近去了／正在學」是在說明類別和順序，不是畫面文案。兩頁用同一組句子，改文案只要改一個地方。
- **考慮過**：關於我頁另外寫一組「正在讀…」文案：同一件事有兩種說法，容易改了一邊忘了另一邊。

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
  - about.md：內文是 2–3 個段落，而且不能有標題，避免多出第二個 H1，也讓 H2 層級維持正確。
  - 作品：`tech` 的每個 id 都要在 `data/tags.yml` 裡（005 FR-9）；`cover` 的兩種圖檔都存在。
- **考慮過**：
  - 在 `content:file:afterParse` hook 丟出錯誤：沒有實測。從警告訊息「ignored because parsing is failed」看，解析流程的錯誤很可能會被同一段程式接住，只變成警告；而且這條路要等 Nuxt Content 解析時才執行，自己讀檔比較單純、可以直接寫單元測試。
  - 建置完成後比對檔案數量：只能知道「少了檔案」，不知道是哪個欄位錯。

## R6. 可以找我聊的事（FR-8、FR-9）

- **決定**：
  - **用法**：`<ServicesSection source="about" title-key="about.services.title" subtitle-key="about.services.subtitle" :contact-link="false" />`。
  - **首頁**：首頁的用法維持原本的輸出。
  - **事件**：
    - 服務卡片的 `email_click` 的 `source` 依 tech-spec 第 7 節維持 `service_card`，兩頁一樣，`topic` 是卡片 id；頭部 Email 是 `source: "about"`（R2）。
    - `career_form_click` 的 `source` 是 `about`。
- **理由**：FR-9 要求「同 002」，事件格式也一樣，分析時才能合併。
- **考慮過**：關於我另外送 `source: about_card`：tech-spec 沒有列這個值，要先改 spec，沒有必要。

## R7. 標題層級與區塊 id

- **決定**：
  - **H1**：只有一個，就是頭部的姓名。
  - **H2**：其他每個主要區塊各一個，用 `<section aria-labelledby>` 標示。
  - **H3**：精選作品與服務卡片的名稱。
  - **區塊 id 與順序**：

| # | 區塊 | id | 標題 |
|---|---|---|---|
| 1 | 頭部 + 故事 | `about-intro-title` | H1（姓名） |
| 2 | 最近在做的事 | `now-title` | H2 |
| 3 | 技術專長 | `skills-title` | H2 |
| 4 | 精選作品 | `projects-title` | H2（卡片名稱 H3） |
| 5 | 寫作 | `writing-title` | H2 |
| 6 | 演講與分享 | `talks-title` | H2 |
| 7 | 最新文章 | `posts-title` | H2 |
| 8 | 可以找我聊的事 | `services-title` | H2（卡片名稱 H3） |

- **理由**：axe 和螢幕閱讀器依標題層級導覽，不能跳號；E2E 用這些 id 檢查區塊順序（同 002）。

## R8. E2E 測試資料

- **決定**：
  - **近況**：沿用 002 的 `tests/fixtures/data/now.yml`（三類都有），用來測 003-AC2。預期的月份：
    - 中文：在讀 2026 年 12 月、最近去了 2026 年 11 月、在學 2026 年 9 月
    - 英文：Dec 2026、Nov 2026、Sep 2026
  - **作品 fixtures**：放在 `tests/fixtures/content/{zh,en}/projects/`，共 5 個：
    - 4 個 `featured: true`，`order` 為 1、2、2、5，兩個 `order: 2` 的 `period` 不同，用來測依期間排序
    - 1 個非精選
    - 用來測 003-AC5。
  - **測試頁**：e2e-fixtures 模組加 `/__e2e/about/:variant`，用 `AboutVariant.vue` 搭配不同資料：
    - `now-no-learning`、`now-empty`：003-AC6
    - `projects-two`、`projects-empty`：003-AC7
    - `writing-empty`、`talks-empty`：003-AC9、AC10 的 0 筆情境
  - **服務卡片**：003-AC4 用正式的 `data/services.yml`，測試讀 yml 比對，同 002-AC6 的做法。
  - **技術專長、寫作、演講**：讀 `tests/fixtures/data/` 的 `skills.yml`、`resume.yml`、`talks.yml`。
  - **建置失敗的情境**：用 Vitest 測 content-validate 與 site-data 的驗證函式，同 002 測 profile 的做法。
- **理由**：同 002 R8，一次建置涵蓋所有情境。

## R9. SEO 與「最後更新」

- **決定**：
  - **title 與 description**：頁面 `<title>` 用 about.md 的 `title`（layout 會加上「· Hannah Wang」），description 用 about.md 的 `description`。標題寫在內容檔裡，改文案不用動程式。
  - **contentSources**：
    - `content/{locale}/about.md`
    - `content/{locale}/blog/`
    - `content/{locale}/projects/`
    - `data/profile.yml`、`now.yml`、`skills.yml`、`resume.yml`、`talks.yml`、`services.yml`
  - **Lighthouse**：LHCI 加測 `/en/about`。
- **理由**：同 001 的頁面慣例；頁尾的「最後更新」要反映所有資料來源。

## R10. 技術專長（FR-11、003-AC8）與 `data/skills.yml`

- **決定**：
  - site-data 模組新增 `skills` 來源，虛擬模組 `#skills`，E2E 改讀 `tests/fixtures/data/skills.yml`。
  - 每項 `label: Localized`、`items: (string | Localized)[]`：技術名稱多半中英相同（`Vue 3`），寫字串即可；有中文說明的項目（「SEO 與預渲染」）寫成 `{ zh, en }`。
  - 3～6 項，`items` 每項至少 1 個。不符合時建置失敗。
  - 顯示：`<ul>`，每項 `<li><strong>{label}</strong>：{items 以「、」（英文 `, `）連接}</li>`。
- **理由**：參考網站的寫法是「粗體類別：清單」，一份 yml 就能維護，順序就是顯示順序。
- **考慮過**：
  - 用 `data/tags.yml` 自動產生：tags 是文章與作品的分類，沒有「類別」層級，也沒有「SEO 與預渲染」這類描述。
  - 寫在 about.md 內文用 Markdown 清單：內文規則是「2–3 段、沒有標題」，混在一起就無法驗證數量。

## R11. 寫作（FR-12、003-AC9）與 `data/resume.yml` 的 `writing`

- **決定**：
  - site-data 模組新增 `resume` 來源，虛擬模組 `#resume`。003 只定義並驗證 `years` 與 `writing`；006 實作時擴充其他欄位（經歷、教學、學歷），驗證函式寫成「未知欄位不報錯」。
  - `writing` 每筆：`year`（整數）、`title: Localized`、`url`（`https://`）、`note?: Localized`。
  - 排序 `sortWriting`：`year` 由新到舊；同一年維持檔案順序。
  - 0 筆（或沒有 `writing` 欄位）時區塊不輸出。
  - 顯示：`<ul>`，每項 `<li>{year}：<ExternalLink>{title}</ExternalLink>，{note}</li>`（沒有 note 就不加逗號）。
- **理由**：006 FR-5 也要列出同一份鐵人賽系列，共用一份資料才不會不一致（spec FR-12 已規定）。
- **考慮過**：獨立 `data/writing.yml`：006 的 FR-9 規定經歷頁內容都放在 `resume.yml`，另開檔案會違反 006。

## R12. 演講與分享（FR-13、003-AC10）與 `data/talks.yml`

- **決定**：
  - site-data 模組新增 `talks` 來源，虛擬模組 `#talks`，E2E 讀 fixture。
  - 每筆：`date`（`YYYY-MM-DD`，必須是真實日期）、`event: Localized`、`title: Localized`、`links?: { label: Localized, url: https }[]`。
  - 排序 `sortTalks`：`date` 由新到舊；同一天維持檔案順序。
  - 日期：`<time datetime="2026-06-29">`，文字用 001 的 `formatLastUpdated(date, lang)`（中文 `2026/06/29`、英文 `Jun 29, 2026`）。`datetime` 直接用原字串；`formatLastUpdated` 用台北時區，`YYYY-MM-DD` 當成 UTC 午夜，換算後仍是同一天。
  - 顯示：`<li><time/> {event}：{title}（<ExternalLink>{label}</ExternalLink>、…）</li>`；沒有連結時不輸出括號。
  - 0 筆時區塊不輸出。
- **理由**：日期格式和頁尾「最後更新」相同，重用同一個函式，語系行為一致。
- **考慮過**：放進 `resume.yml`：006 的「教學與社群」是組織清單，不是逐場活動，格式不同；分開比較清楚。

## R13. 效能預估

- **決定**：新區塊是純文字清單，用 `<ul>` 直接輸出，沒有 client 端狀態；不新增套件。三份資料加起來只有幾 KB，會進入頁面的 payload。
- **實測（T096）**：`/about`、`/en/about` 的 JS 都是 143,415 bytes，低於 153,600；四項分數為效能 100、無障礙 100、最佳做法 96、SEO 100；LCP 0.9 s，CLS 都是 0。
- **無障礙調整**：axe 的 `link-in-text-block` 規則要求文字中的連結不能只靠顏色區分，所以寫作與演講清單裡的連結加了底線。
