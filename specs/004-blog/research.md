# Research: 004 技術文章

依 spec（含 Session 2026-12-11、2026-12-16 的 Clarifications）、憲章與 001～003 已完成的程式整理。每項寫「決定、理由、考慮過的其他做法」。套件行為以 Context7 查到的官方文件為準（2026-12-16）。

## R1. 路由與預先產生

- **決定**：
  - `app/pages/blog/index.vue`：第 1 頁。
  - `app/pages/blog/page/[page].vue`：第 2 頁起。`page` 不是 ≥ 2 的整數，或超過總頁數時回 404（`createError`）；`/blog/page/1` 也回 404，不產生檔案（FR-1）。
  - `app/pages/blog/[slug].vue`：站內文章頁。找不到、外部文章、正式建置中的草稿一律 404。
  - 不另外列預先產生的路由：Nuxt 的預先產生會從 `/blog` 的分頁連結與文章連結一路爬到所有頁面。外部文章與草稿沒有站內連結，所以不會產生頁面（FR-4、FR-12）。
  - 移除 001 T020 的暫時頁與 `nitro.prerender.routes` 的 `/blog/sample`、`/en/blog/sample`。
- **理由**：分頁與文章頁都是靜態 HTML（004-AC1），不用維護路由清單；新增文章只要加 Markdown（憲章 VI）。
- **考慮過**：在 `nitro.prerender.routes` 列出所有分頁與文章。要在 nuxt.config 讀內容檔、重複分頁規則，容易和頁面不一致。

## R2. 列表資料：一次取得目前語系的所有文章摘要

- **決定**：新增 `useBlogIndex()`，用 `useAsyncData("blog-index-<lang>")` 取得目前語系所有已發布文章的摘要（`path`、`title`、`description`、`date`、`tags`、`external`、`draft`），依日期新到舊排序。列表第 1 頁、第 N 頁、標籤篩選、文章頁的相關文章都用這一份資料，再交給純函式切頁、篩選、挑選（R3、R8）。
  - 語系在建立時固定，不監看語系（同 2026-12-16 對 `useLatestPosts` 的修正：監看語系會讓 Nuxt Content 在瀏覽器端查詢，把整個集合存進 localStorage，違反 008 FR-7a）。
  - 草稿：`import.meta.dev` 時包含草稿並帶 `draft: true`，其他時候 `.where("draft", "=", false)`（FR-12）。
- **理由**：
  - 標籤篩選要在瀏覽器端對全部文章進行（FR-3），資料必須已經在頁面上。預先產生時，`useAsyncData` 的結果寫進每頁的 payload，瀏覽器直接讀，不會在瀏覽器端呼叫 `queryCollection`。
  - 摘要只有幾個短欄位，文章數到上百篇時 payload 仍只有數十 KB。
- **考慮過**：每頁只查 10 篇。標籤篩選就得在瀏覽器端查詢，會下載整個集合的 SQL dump 並寫入 localStorage。

## R3. 標籤篩選（FR-3、004-AC2、Clarification 2026-12-16）

- **決定**：
  - 標籤列依 `data/tags.yml`（虛擬模組 `#tags`）的順序列出全部標籤，前面加「全部」。每個標籤是連到 `/blog?tag=<id>` 的 `NuxtLinkLocale`，目前的標籤加 `aria-current="true"`。標籤列在 `/blog` 和 `/blog/page/N` 都顯示，連結一律指向第 1 頁。
  - 篩選只在 `/blog` 生效：`?tag=` 有值時用 `filterByTag()` 篩出全部符合的文章，全部列出、不顯示分頁；0 篇時顯示「沒有符合的文章」。`tag` 不在 `#tags` 時同樣是 0 篇。
  - **避免閃一下**：預先產生的 HTML 不知道網址的 `?tag=`，會先顯示未篩選的第 1 頁。在 `<head>` 加一小段同步 script（和 001 主題 script 同樣做法）：網址有 `tag` 參數時在 `<html>` 加 `data-blog-filter`，CSS 先隱藏列表與分頁；Vue 接手、篩選完成後移除這個屬性。
- **理由**：連結切換用前端路由，不重新載入；重新整理後由網址還原狀態（004-AC2）。隱藏而不是先顯示錯的內容，避免讀者看到內容跳動。
- **考慮過**：
  - 每個標籤預先產生一個靜態頁（`/blog/tag/vue`）：spec 已定網址是 `?tag=`。
  - 不處理閃動：直接開分享出去的篩選連結時，會先看到 10 篇未篩選的文章再跳成篩選結果。

## R4. 閱讀時間（FR-5、004-AC8）

- **決定**：在 Nuxt Content 的 `content:file:afterParse` hook 計算，寫進 front matter 以外的欄位 `readingTime`（collection schema 加 `readingTime: z.number().optional()`；官方文件的做法）。計算放純函式 `readingMinutes(markdown, lang)`：
  1. 去掉 front matter、HTML 註解、圍起來的程式碼區塊（```` ``` ````、`~~~`）。
  2. 去掉 Markdown 符號，連結只留文字、不算網址，圖片不算。
  3. 中文文章：字數 = 漢字數 + 其中英數單字數，每分鐘 400；英文文章：單字數，每分鐘 200。
  4. 無條件進位，最少 1 分鐘。
  - 語系依檔案路徑（`/zh/blog/`、`/en/blog/`）判斷。行內程式碼（`` `x` ``）照算，spec 只排除程式碼區塊。
- **理由**：建置時算好，瀏覽器端不用處理文字；純函式可以直接用 004-AC8 的例子寫單元測試。中文文章常夾英文單字，只算漢字會低估。
- **考慮過**：在頁面用 `body` 的 AST 計算：每次渲染都算，且要在伺服器端遍歷 AST。

## R5. 文章頁渲染、目錄與程式碼區塊（FR-6、FR-7、004-AC3）

- **決定**：
  - 內文用 `<LazyContentRenderer hydrate-never>`（同 003 R1）：伺服器輸出 HTML，瀏覽器不下載 Markdown 渲染程式。
  - **目錄**：`content.build.markdown.toc.depth: 3`（預設只到 H2），資料來自 `body.toc`。桌機（`lg` 以上）放在右側欄、`position: sticky`；手機放在文章開頭的 `<details>`（預設收合）。目錄項目是一般的 `<a href="#id">`，點擊後瀏覽器原生捲動並在網址加上錨點（004-AC3）。目錄沒有標題時不輸出。
  - **語法高亮**：Nuxt Content 內建 Shiki，設定 `highlight.theme`：`default` 是深色主題、`light` 是淺色主題，語言限定常用的（`ts`、`js`、`vue`、`html`、`css`、`json`、`bash`、`yaml`、`md`）。Shiki 多主題會把淺色的顏色放在 CSS 變數；在 `base.css` 依 `[data-theme="light"]` 切換（我們用 `data-theme`，不是 `html.light`）。
  - **複製按鈕**：覆寫 `app/components/content/ProsePre.vue`，在 `<pre>` 旁輸出 `<button data-copy-code>`。因為內文不會 hydrate，由文章頁在 `onMounted` 對文章容器加一個事件監聽（事件委派），點擊時用 `navigator.clipboard.writeText` 複製對應 `<pre>` 的文字，按鈕文字暫時改成「已複製」，並透過 `aria-live` 區域通知。
  - 內文不可以有 H1（H1 是文章標題），由 content-validate 檢查（R9）。
- **理由**：文章頁唯一需要 JS 的是複製與分享，用事件委派和延遲 hydration，避免整篇內文 hydrate。
- **語法高亮與 tokens**：Shiki 主題的顏色寫在產生的 HTML，不在 `tokens.css`。程式碼區塊的底色、外框、字型仍用 tokens；語法顏色選對比足夠的主題（候選 `github-dark-default`／`github-light-default`），由 axe（深淺兩色）確認 ≥ 4.5:1。依憲章 3.1.0 IV 的例外。
- **考慮過**：
  - 自己寫一套語法顏色 tokens 再用 Shiki 的 CSS 變數主題：要維護十幾個 token 與 Figma Variables，MVP 不值得。
  - 整篇內文 hydrate 讓 ProsePre 自己處理點擊：003 實測 ContentRenderer hydrate 會超過 LHCI 的 JS 上限。

## R6. 分享（FR-13、004-AC6、AC7）

- **決定**：
  - 新元件 `ShareMenu`，以 Reka UI `DropdownMenu` 為基礎，在文章頁用 `<LazyShareMenu hydrate-on-interaction>`（同導覽列的語系切換）。
  - 分享網址 = 文章的 canonical 網址：`https://hannahtw.com` + 目前語系的路徑（i18n `baseUrl` 已設定）。
  - LinkedIn：`https://www.linkedin.com/sharing/share-offsite/?url=<網址>`；X：`https://x.com/intent/post?url=<網址>&text=<標題>`。兩者都是 `target="_blank" rel="noopener"` 的連結（憲章 4）。網址由純函式 `shareLinks(url, title)` 產生。
  - 複製連結：`navigator.clipboard.writeText`，成功後在 `aria-live="polite"` 區域顯示「已複製連結」約 2 秒。
  - 系統分享面板：`navigator.share` 存在且 `matchMedia("(pointer: coarse)")` 成立（觸控裝置）時，點「分享」直接呼叫 `navigator.share({ title, url })`，不開選單。使用者取消時不顯示錯誤。
- **理由**：spec 指定只有手機改用系統面板；桌機 Safari 也支援 `navigator.share`，所以要再判斷是否為觸控裝置。
- **考慮過**：用 user agent 判斷手機：不可靠，也不符合漸進增強。

## R7. SEO：title、OG 圖、結構化資料、sitemap（FR-9、FR-10、004-AC4、AC5）

- **title、description**：文章頁 `useSeoMeta({ title, description, ogType: "article" })`；canonical 與 hreflang 由 001 的 layout 輸出。
- **OG 圖**：安裝 `nuxt-og-image`（憲章技術基準已列）。
  - 依 tech-spec 第 9 節做共用版型 `app/components/OgImage/Default.takumi.vue`，文章頁 `defineOgImage("Default", { title, description, type }, { width: 1200, height: 630 })`。
    - 實作時確認：nuxt-og-image 7 的版型檔名必須帶渲染器後綴（`.takumi.vue`／`.satori.vue`），`defineOgImageComponent` 已改名為 `defineOgImage`。選用官方建議的 Takumi（需安裝 `@takumi-rs/core`）。
    - 顏色：渲染器不讀 CSS 變數，`nuxt.config.ts` 建置時用 `shared/tokens.ts` 的 `readTokenHexes` 從 tokens.css 讀出色碼放進 `appConfig.og`，版型不寫色碼（旅遊地圖也改用同一個函式）。
  - `ogImage.zeroRuntime: true`：建置時產生 PNG，部署後沒有 `/_og` 伺服器端程式（官方文件：只在建置時變動的圖片建議用這個模式；我們是純靜態網站，本來就沒有伺服器）。
  - 中文字型：渲染器只讀 woff／ttf／otf，且字型要在 `@nuxt/fonts` 設 `global: true` 才拿得到；`ogImage.fontSubsets` 加入繁體中文子集。只用標題字重（700），並在實作時記錄建置時間（tech-spec 第 9 節的待確認事項）。
- **結構化資料**：用 `useHead` 輸出一段 `application/ld+json`：`BlogPosting`，含 `headline`、`description`、`datePublished`、`inLanguage`、`url`（canonical）、`image`（OG 圖網址）、`author`（`Person`，姓名取自 `#profile`、`url` 為關於我）。不另裝 nuxt-schema-org。
- **sitemap**：安裝 `@nuxtjs/sitemap`，放在 `@nuxt/content` 之前（官方要求）。
  - 文章 collection 的 schema 加 `sitemap: defineSitemapSchema({ name: "blog_zh", filter: (e) => !e.draft && !e.external })`（英文同理）。外部文章與草稿不進 sitemap（004-AC4、AC5）。
  - `sitemap.exclude: ["/__e2e/**"]`，測試頁不進 sitemap。
  - 實作結果：i18n 開啟時模組依語系拆檔，輸出 `/sitemap_index.xml`（`/sitemap.xml` 也是同一份索引），底下是 `/__sitemap__/zh-TW.xml` 與 `/__sitemap__/en.xml`，中英文網址互相標 `hreflang`。E2E 從索引讀出各語系檔再檢查網址。
- **建置時間（T034，2026-12-16 實測）**：測試資料 12 篇文章、產生 13 張 OG 圖，`E2E_FIXTURES=1 pnpm generate` 約 8 秒；正式內容（尚無文章）開或關 OG 圖都約 7 秒。每張圖不到 0.1 秒，文章數到數百篇前不需要處理。
- **理由**：sitemap 只在 004 的 spec 出現，由這個功能加入；外部文章和草稿的排除規則寫在 collection 定義旁邊，比在設定檔列網址好維護。
- **考慮過**：自己寫 sitemap 產生程式：要處理 i18n 的 hreflang，套件已處理。

## R8. 相關文章（FR-8、Clarification 2026-12-16）

- **決定**：純函式 `pickRelated(current, posts, n = 3)`：
  1. 候選：同語系、不是這篇本身的全部已發布文章（含外部文章；R2 的摘要）。
  2. 依和這篇的共同標籤數由多到少，相同時依日期新到舊（日期也相同時依 `path`，結果才固定）。
  3. 取前 3 篇。因為沒有共同標籤的文章排在後面且依日期排序，「不足 3 篇時用最新文章補滿」自然成立。
  4. 0 篇時不顯示區塊。
- 作者卡：大頭照、`#profile` 的姓名與一句介紹、連到 `/about`；大頭照 `loading="lazy"`。
- **理由**：一個排序規則同時涵蓋「同標籤優先」與「補滿」，測試簡單。

## R9. 建置時的內容檢查（FR-11、FR-14、004-AC9）

- **決定**：擴充 003 的 `modules/content-validate.ts`，加入 `checkBlog()`：
  - 檔名只能是英文小寫、數字與 `-`（007 FR-4a 的規則，先套用在文章）。
  - front matter 用 `schemas/content.ts` 新增的 `blogSchema(lang)` 檢查：`title`、`description` 必填非空白；`date` 是日期；`tags` 是陣列；`draft` 是布林；`external` 選填，必須是 `https://` 網址。
  - `tags` 每個 `id` 都要在 `data/tags.yml`，錯誤訊息格式同作品：`content/zh/blog/x.md tags[0]：vuejs 不在 data/tags.yml`（004-AC9）。
  - 站內文章（沒有 `external`）內文不可以有 H1，且不可以是空的。
  - E2E 建置改檢查 `tests/fixtures/content/`。
  - `content.config.ts` 的 `blogSchema` 改從 `schemas/content.ts` 匯入，兩邊共用一份（同 003 的做法）。
- **理由**：Nuxt Content 遇到 front matter 錯誤只會略過檔案（003 R5 實測），必須自己檢查才能讓建置失敗。
- **考慮過**：只靠 collection schema：寫錯標籤時文章會靜悄悄消失。

## R10. 列表項目與標題層級

- **決定**：
  - 沿用 002 的 `PostListItem`，加兩個 props：`description`（列表頁顯示摘要，FR-2；首頁、關於我不顯示）、`headingLevel`（預設 3）。在開發環境顯示草稿時，草稿加「草稿」標示（FR-12）。
  - `/blog`：H1「文章」→ 列表用 sr-only 的 H2「文章列表」→ 每篇 H3。標籤列是 `<nav aria-label="標籤">`。
  - 文章頁：H1 標題 → 內文 H2、H3 → 文末「相關文章」H2（每篇 H3）、作者卡不用標題（`<aside aria-label>`）。
- **理由**：標題層級不跳號（憲章 II、axe）；外部文章的「外部」標示與新分頁行為直接沿用 PostListItem，凡是出現的地方都一致（FR-4）。

## R11. 沒有任何已發布文章

- **決定**：列表位置顯示「還沒有文章」，不顯示標籤列以外的內容與分頁（已補進 spec FR-1）。
- **理由**：剛上線或測試資料為 0 篇時頁面不能是空白。

## R12. E2E 測試資料

- **決定**：
  - `tests/fixtures/content/zh/blog/` 擴充為 **12 篇已發布**（含原本的外部文章 C）+ 1 篇草稿：全部帶 `vue` 標籤（004-AC2 的「12 篇 Vue 文章」），其中幾篇另外帶 `nuxt`、`a11y`，用來測相關文章排序；`career` 沒有文章，測「沒有符合的文章」。
  - 其中一篇站內文章有 H2、H3（目錄）、程式碼區塊（複製按鈕），正文剛好 1,000 個中文字（004-AC8，3 分鐘）。
  - `tests/fixtures/content/en/blog/` 維持 2 篇（002-AC10 需要），其中一篇正文 150 個英文單字（004-AC8，1 分鐘）。
  - 002、003 的最新文章測試是從測試資料動態計算預期結果（`fixturePosts`），新增文章不用改測試；實作時跑一次確認。
  - 004-AC9（建置失敗）用 Vitest 測 `validateContent`，加 quickstart 手動改壞資料驗證（同 003、009）。
  - 004-AC1 的「獨立 HTML 檔」：E2E 檢查 `.output/public/blog/page/2/index.html` 存在，並用不執行 JS 的請求確認內容是第 11、12 篇。
  - 004-AC4、AC5 的 sitemap：E2E 讀 `/sitemap_index.xml` 列出的各語系 sitemap，確認沒有外部文章與草稿的網址。
- **考慮過**：用 `/__e2e/blog/*` 測試頁：分頁需要真的靜態路由，測試頁做不到。

## R13. 效能與 Lighthouse

- **列表頁**：要 hydrate（標籤篩選），但只有標籤列、列表、分頁幾個小元件；payload 只有摘要。
- **文章頁**：內文 `hydrate-never`，分享選單延遲 hydration，複製按鈕只是一段事件監聽；OG 圖、JSON-LD 不增加 JS。
- **LHCI**：網址清單把 `/blog/sample` 換成測試資料的一篇站內文章，並加入 `/blog/page/2`、`/en/blog`。JS 上限 153,600 bytes 照舊。實作時記錄實測數字（同 003 R1）。
- **字型**：Noto Sans TC 設 `global: true` 是為了 OG 圖；確認網頁的字型載入方式沒有因此改變（不能多下載整套中文字型）。若會影響網頁，改成只給 nuxt-og-image 的本地字型檔。
