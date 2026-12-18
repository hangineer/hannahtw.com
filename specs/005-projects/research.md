# 005 作品集：技術研究

每一項用「決定 → 理由 → 考慮過的做法」記錄。沿用 004 的做法時直接引用，不重複說明。

## R1. 路由與預先產生

- **決定**：`/projects`（列表）與 `/projects/[slug]`（詳細頁），英文版加 `/en`。詳細頁由列表卡片的連結被預先產生程式爬到；找不到的 slug 丟 404（同 004 R1）。取代 001、003 的暫時頁。
- **理由**：作品數量少（4–6 個），沒有分頁；靠爬取就不必另外列路由。
- **考慮過**：在 `nitro.prerender.routes` 手動列出作品網址：新增作品時要多改一個地方。

## R2. 列表資料：一次取得目前語系的所有作品摘要

- **決定**：新增 `useProjectIndex()`：在建置時用 `queryCollection` 取得目前語系全部作品的摘要（`path`、`title`、`summary`、`cover`、`coverAlt`、`category`、`tech`、`order`、`period`、`featured`），依 `compareProjects`（`app/utils/project.ts`，003 已有）排好。語系在 setup 時固定、`useAsyncData` 用固定 key、不 `watch` 語系（同 004 R2）。列表、上一個／下一個都用這份資料。
- **理由**：瀏覽器端呼叫 `queryCollection` 會把整份內容資料庫寫進 localStorage，違反 008 FR-7a。作品很少，整份摘要放進 payload 很小。
- **考慮過**：改寫 `useFeaturedProjects` 讓它也回傳全部作品：關於我頁不需要全部作品，payload 會變大。保留原本的，兩者共用 `compareProjects`。

## R3. 類別（FR-2、005-AC1）

- **決定（2026-12-17 修訂）**：不提供類別篩選。列表一次顯示全部作品；`ProjectCard` 加 `showCategory` prop，作品列表傳 `true`，在名稱上方顯示類別名稱（`projects.category.<id>`，多個以「 · 」分隔，`data-testid="project-category"`）；關於我頁的精選作品不顯示。
- **理由**：原本用 Reka UI `ToggleGroup` 單選篩選（網址 `?category=`）。頁首的深淺色切換用 Reka `Toggle`（在全站共用的入口 chunk），`ToggleGroup` 和它共用模組，打包工具就把 ToggleGroup 一起放進入口 chunk（約 +6.3 KB 未壓縮），首頁、部落格等 11 頁的 JS 超過 153,600 bytes 上限（R10）。Hannah 決定上限不變、拿掉篩選（spec Clarifications 2026-12-17）。作品預計只有 4～6 個，全部列出也找得到。
- **跟著移除**：`parseCategory`、`filterByCategory`、文案 `projects.filterLabel`、`projects.all`、`projects.emptyCategory`；004 的 `BLOG_FILTER_SCRIPT`／`data-blog-filter` 維持原名，只給 `/blog?tag=` 用（原本一般化成 `LIST_FILTER_SCRIPT` 的改動已還原）。
- **考慮過**：
  - 每個類別產生 `/projects/category/<id>` 靜態頁、列表不 hydrate：可以留住篩選，但要改網址與 spec，作品數量少時不划算。
  - 調高 JS 上限：Hannah 選擇不調。

## R4. 技術標籤連到文章（FR-9、005-AC9）

- **決定**：
  - 新增純函式 `tagsWithPosts(posts)`（`app/utils/blog.ts`）：從 `useBlogIndex()` 的文章摘要取出有文章的標籤 id（含外部文章，因為 `/blog?tag=` 也會列出外部文章；正式建置不含草稿）。
  - `ProjectCard` 新增 prop `linkedTags: ReadonlySet<string>`：在集合裡的技術標籤是連到 `/blog?tag=<id>` 的 `NuxtLinkLocale`，其他只顯示文字。父元件（作品列表頁、詳細頁、關於我的精選作品）各呼叫一次 `useBlogIndex()` 再傳進去。`useBlogIndex` 用固定 key，同一頁呼叫多次只查詢一次。
  - 文章頁標籤的顏色（004 改成 `text-accent`）與作品的技術標籤分開：作品的技術標籤是連結時用連結樣式，不是連結時維持原本的標籤樣式，讓讀者分得出哪些可以點。
- **理由**：卡片本身不查詢資料（不需要 async setup），比較容易在不同頁面重用；「有沒有文章」只在一個地方計算。
- **考慮過**：在 `ProjectCard` 裡呼叫 `useBlogIndex()`：每張卡片都要等待資料，元件變成 async。

## R5. 詳細頁版面（FR-5～FR-7、005-AC2～AC6）

- **決定**：
  - 版面：封面 → H1 名稱 → 資訊列（期間、角色、技術，`<dl>`）→ 內文（4 個 H2 段落，`ContentRenderer`）→ H2「連結」（`links` 用 `ExternalLink`，新分頁、`rel="noopener"`，加「在新分頁開啟」的 sr-only 提示）→ 上一個／下一個（`<nav>`，`rel="prev"`／`rel="next"`）。
  - 上一個／下一個：`useProjectIndex()` 的排序結果中找目前作品的位置，取前後一個；首尾沒有就不輸出那個連結（AC5、AC6）。
  - 封面：列表卡片 `loading="lazy"`（005-AC4，沿用 `ProjectCard`）。詳細頁的封面在第一個畫面、通常是 LCP，用 `fetchpriority="high"`、不延遲載入；替代文字一樣用 `coverAlt`。005-AC4 的「延遲載入」指列表卡片，E2E 依此撰寫。
  - 畫面放在 `ProjectDetail` 元件，頁面用 `<LazyProjectDetail hydrate-never>` 渲染（2026-12-17，R10）；頁面只負責查資料與 head。
- **理由**：整頁都是靜態文字與連結，不需要 Vue 接手；詳細頁封面延遲載入會讓 LCP 變慢，違反憲章 III。
- **考慮過**：4 個段落寫在 front matter 由頁面排版：clarify 已選擇內文 H2（Session 2026-12-16）。

## R6. 建置時檢查 4 個 H2（FR-8、005-AC12）

- **決定**：`modules/content-validate.ts` 的 `checkProjects` 加內文檢查：去掉 HTML 註解與程式碼區塊後，取出所有 `## ` 開頭的行，必須剛好依序是該語系的 4 個標題（中文 `背景`、`我的角色`、`技術挑戰與解法`、`成果`；英文 `Background`、`My Role`、`Challenges & Solutions`、`Outcome`）。不能有 H1。錯誤訊息：
  - 缺少：`<檔案>：缺少「## 成果」`
  - 順序錯或多出其他 H2：`<檔案>：H2 必須依序是「背景、我的角色、技術挑戰與解法、成果」，目前是「…」`
  - 標題字串放在 `schemas/content.ts` 的 `PROJECT_SECTIONS`，頁面不需要知道（內文自己帶標題）。
- **理由**：spec 規定固定段落；只允許這 4 個 H2 最好檢查，也保證詳細頁固定的「連結」H2 不會和內文重複。
- **考慮過**：只檢查 4 個標題有出現、允許其他 H2：容易寫出和固定段落順序不一致的頁面。

## R7. SEO 與分享圖（FR-10、005-AC13）

- **決定**：
  - 詳細頁 `useSeoMeta({ title, description: summary, ogImage })`；列表頁 title「作品」、description 用 `projects.description`，分享圖用 layout 的全站預設圖（004 R7）。
  - 分享圖：`nuxt.config.ts` 的 `content:file:afterParse` hook（004 已用來算閱讀時間）遇到 `projects_zh`／`projects_en` 時，檢查 `public/<cover>.jpg` 是否存在，存在就寫入 `ogImage: "<cover>.jpg"`；詳細頁用 `ogImageUrl(site.url, ogImage)`（004 的函式），沒有時就是 `/og-default.png`。缺 `.jpg` 不報錯。
  - 不輸出作品的結構化資料（spec 沒有要求）。
  - sitemap：作品頁由預先產生的路由自動列入，不需要額外設定。
- **理由**：檢查檔案存在要在建置時做，頁面在瀏覽器端無法得知；寫進 content 欄位就能和其他欄位一起查詢。
- **考慮過**：在 front matter 另加 `ogImage` 欄位：多一個要手寫的欄位，且 clarify 決定依封面路徑自動對應。

## R8. 「還沒有作品」（FR-2、005-AC14）

- **決定**：0 個作品時，列表位置顯示「還沒有作品」（`data-testid="project-empty"`）。（2026-12-17 拿掉篩選後，不再有「這個類別還沒有作品」與類別按鈕。）
- **E2E**：同一次建置只能有一份作品資料，「0 個作品」用 001～009 既有的測試頁做法：`/__e2e/projects/empty` 用同一個列表元件、傳入空陣列（`modules/e2e-fixtures.ts` 加一組變體）。所以列表的主體抽成 `ProjectIndex` 元件，props 是作品陣列。

## R9. E2E 測試資料

- **決定**：
  - `tests/fixtures/content/{zh,en}/projects/` 的 5 個作品改成：內文都有 4 個 H2；類別 A `[work]`、B `[work, community]`、C `[community]`、D `[oss]`、E `[work]`，沒有 `design`；A 的 `tech: [vue, career]`（`career` 沒有測試文章，AC9）。`order`、`period` 維持 003 測試用的值，只把 fixture-e 的 `order` 從 0 改成 6（它不是精選作品，003 的測試不受影響）。順序 A → B → C → D → E，可照 005-AC5 原文測試（A 沒有上一個、B 的前後是 A 與 C）。
  - 分享圖測試（AC13）需要一張 `.jpg`：新增 `tests/fixtures/public/images/fixtures/project-a.{avif,webp,jpg}`（極小的圖），`modules/e2e-fixtures.ts` 在 E2E 建置時把 `tests/fixtures/public` 加進 `nitro.publicAssets`；content-validate 和 afterParse hook 在 E2E 時也會檢查這個資料夾。作品 A 的 `cover` 改成 `/images/fixtures/project-a`。正式網站不會有這些檔案。
  - 003 的測試依賴作品 A 的 cover alt「測試封面」與排序，維持不變；003-AC5 的 cover 斷言如有寫死路徑要一起更新。
- **理由**：讓 AC1、AC5、AC6、AC9、AC13 用同一份資料測完。

## R10. 效能與 Lighthouse

- **決定**：LHCI 網址清單加入 `/projects/fixture-a`、`/en/projects`；JS 上限照舊 153,600 bytes。沒有互動的部分都不 hydrate（`hydrate-never`），瀏覽器不下載那些元件的 JS：
  - 作品列表：`<LazyProjectIndex hydrate-never>`。
  - 作品詳細頁：畫面抽成 `ProjectDetail` 元件，頁面只查資料，用 `<LazyProjectDetail hydrate-never>` 渲染（內文的 `ContentRenderer` 也一併不下載）。
  - 關於我的精選作品：`<LazyFeaturedProjects hydrate-never>`；有文章的標籤改在 `useFeaturedProjects` 裡只查文章的 `tags` 欄位，不呼叫 `useBlogIndex`（省下一個 chunk 請求）。
- **量法**：LHCI 的靜態伺服器不壓縮小檔，而且把每個請求的 header（約 350 bytes）也算進 JS 傳輸量，所以 chunk 數量會影響結果。找原因時用 rolldown 的 `generateBundle` 輸出入口 chunk 各模組大小比較（臨時 plugin，未留在專案裡）。
- **實測（2026-12-17，T026，E2E 測試資料建置，行動版）**：
  - 005 之前（HEAD d6f9378）：`/`、`/en` 153,125；`/about`、`/en/about` 152,668；`/blog` 152,580；`/blog/page/2` 154,264；`/en/blog` 153,117；`/blog/post-d` 153,401；`/projects`（暫時頁）146,954；`/resume` 146,971；`/travel` 149,091。
  - 第一版（有篩選）：11 頁超過上限，最大 `/projects` 160,393。入口 chunk 多了 Reka ToggleGroup（約 +6.3 KB 未壓縮）與路由表、`contentSources`（約 +1 KB）。全站合併共用 chunk（rolldown `codeSplitting.groups`）試過，每頁升到 171～177 KB，沒採用。
  - 最終版：`/`、`/en` 152,972；`/about` 153,178；`/en/about` 152,618；`/blog` 152,427；`/blog/page/2` **154,111**；`/en/blog` 152,964；`/blog/post-d` 153,264；`/projects`、`/en/projects` 148,860；`/projects/fixture-a` 152,356；`/resume` 146,821；`/travel`、`/en/travel` 148,941。四項分數都 ≥ 95（效能 99～100、無障礙 100、最佳做法 96、SEO 100）。
  - 只剩 `/blog/page/2` 超過上限，005 之前就已經超過（154,264），屬於 004，不在 005 處理。
- **程式碼區塊的影響（2026-12-17）**：內文有程式碼區塊或清單時，`ProsePre`、`ProseUl`、`ProseLi` 的 chunk 會被預先載入（就算內文不 hydrate；文章頁也一樣），每個多約 350 bytes 的 header。fixture-a 加了程式碼區塊（測複製按鈕）後，`/projects/fixture-a` 為 153,708～154,020，超過上限約 100～400 bytes。
  - 試過用 rolldown `codeSplitting.groups` 只把 `useProjectIndex` 與 `utils/project.ts` 併成一個 chunk：設定後 rolldown 改用另一套全站分 chunk 方式，每頁多約 4.5 KB（首頁 157,498），已還原。
  - 同一份程式重量兩次差約 300 bytes，差距在幾百 bytes 內時，量一次不足以判斷。
  - **待決定**：見 tasks 與 Hannah 的決定。
