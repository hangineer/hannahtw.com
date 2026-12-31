---

description: "Task list for 002 首頁"
---

# Tasks: 002 首頁

**Input**: Design documents from `specs/002-home/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。測試任務放在各故事的實作任務之前，先確認會失敗。

**Organization**: 依使用者故事分組。spec 有 3 個故事，加上「目標」裡的「知道 Hannah 是誰」。第一個畫面是自我介紹（002-AC1），所以把它排成 MVP；旅行地圖模組沒有對應的故事，另立 US4。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 自我介紹與狀態泡泡：知道 Hannah 是誰、最近在做什麼 | 目標 + 故事 2；FR-1～8；002-AC1～AC5、AC11、AC12 |
| US2 | 最新文章 | 故事 1；FR-9；002-AC9、AC10 |
| US3 | 提供的服務：寫信給 Hannah | 故事 3；FR-10～14；002-AC6～AC8、AC13 |
| US4 | 旅行地圖模組（地圖顯示在 009 旅行足跡頁） | research R5 |

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可平行（不同檔案、不依賴未完成的任務）
- **[Story]**: 所屬故事（US1～US4）
- 路徑依 plan.md「Source Code」：程式碼在 `app/`，本地模組在 `modules/`，資料在 `data/`、`content/`、`locales/`，測試在 `tests/`
- 設計依據的編號：R1～R9 = research.md；§1～§7 = contracts/ui-contract.md

---

## Phase 1: Setup（依賴與 JS 預算）

**Purpose**: 安裝建置時專用的套件，並先騰出首頁 JS 預算（R7、R9）。**R7 沒做完，後面加任何首頁內容都會讓 Lighthouse CI 失敗。**

- [X] T001 在 `package.json` 的 devDependencies 加入 `d3-geo@^3.1.2`、`topojson-client@^3.1.0`、`world-atlas@^2.0.2`、`i18n-iso-countries@^7.14.0`，以及 `@types/d3-geo`、`@types/topojson-client`，執行 `pnpm install` 更新 `pnpm-lock.yaml`（R10）
- [X] T002 先記錄基準：`pnpm generate && pnpm lhci`，把 `/` 的 `resource-summary:script:size` 寫在 `specs/002-home/research.md` R7 的「現況」下方
- [X] T003 把 `app/components/AppHeader.vue` 裡的 `MobileMenu`、`LocaleSwitcher` 改成 `<LazyMobileMenu hydrate-on-interaction>`、`<LazyLocaleSwitcher hydrate-on-interaction>`，讓 Reka UI 的 Dialog、DropdownMenu 與 floating-ui 移出入口 chunk（R8 第 1 點）；001 的 E2E（`tests/e2e/001-site-shell.spec.ts` 的 001-AC2、`tests/e2e/focus.spec.ts`）要仍然通過
- [X] T004 確認 vue-i18n 只打包 runtime：檢查 `.output/public/_nuxt/` 的入口 chunk 沒有 message compiler；若有，在 `nuxt.config.ts` 的 `i18n` 調整成只用預先編譯的訊息（R7 第 2 點）
- [X] T005 重跑 `pnpm generate && pnpm lhci`，把 T003、T004 後 `/` 的 JS 大小寫進 research R7；若仍 ≥ 145,000 bytes（剩不到 5%），停下來回報，改走 R7 的備案（需要先改 001 spec）

**Checkpoint**: 001 的測試全部通過，首頁 JS 明顯低於 153,600 bytes

---

## Phase 2: Foundational（所有故事共用的前置）

**Purpose**: 資料驗證、共用函式、測試骨架。**完成前不能開始任何故事。**

### 資料層

- [X] T006 [P] 撰寫 `tests/unit/siteData.test.ts`：`modules/site-data.ts` 匯出的 `validateNow`、`validateServices`、`validateTravel`、`validateTags` 各一組案例，每條規則一個「失敗」案例並斷言錯誤訊息包含檔名、索引與欄位，加一個「全部合法」案例；規則依 data-model.md 的 `NowItem.type`、`NowItem.text`、`NowItem.updatedAt`、`Service.id`、`Service.title`、`Service.description`、`Service.icon`、`Service.action`、`Service.url`、`TravelPlace.code`、`TravelPlace.cities`、`TravelPlace.links`、`Tag.id`、`Tag.name`，以及 data-model.md「Service」的「剛好 6 筆」
- [X] T007 [P] 擴充 `tests/unit/` 既有的 profile 驗證測試（沒有就新增 `tests/unit/profileSchema.test.ts`）：data-model.md 的 `Profile.intro`、`Profile.bio`、`Profile.avatar`（不含副檔名、`.avif` 與 `.webp` 兩個檔案都要存在）
- [X] T008 建立 `modules/site-data.ts`（R1）：匯出 T006 的四個驗證函式；`setup` 讀 `data/now.yml`、`data/services.yml`、`data/travel.yml`、`data/tags.yml`，任一不合法就 `throw` 並列出所有錯誤；通過後用 `addTemplate` 提供 `#now`、`#services`、`#travel`、`#tags`，用 `addTypeTemplate` 宣告型別，檔案加入 `nuxt.options.watch`；`E2E_FIXTURES=1` 時 `now.yml` 改讀 `tests/fixtures/data/now.yml`。做法照抄 `modules/profile-schema.ts`；`TravelPlace.code` 用 `i18n-iso-countries` 的 `isValid` 驗證。在 `nuxt.config.ts` 的 `modules` 註冊（放在 `./modules/profile-schema` 之後）
- [X] T009 修改 `modules/profile-schema.ts`：`Profile` 型別加 data-model.md 的 `Profile.bio`；`Profile.intro`、`Profile.bio` 加長度上限；`Profile.avatar` 改成不含副檔名並檢查 `public/<avatar>.avif`、`public/<avatar>.webp` 存在
- [X] T010 更新 `data/profile.yml`：`intro`、`bio` 填入符合 data-model.md `Profile.intro`、`Profile.bio` 的中英文；`avatar: /images/avatar`。內容向 Hannah 確認，確認前用合法的暫定文字並在檔案註解標示「待 Hannah 確認」
- [X] T011 [P] 放入大頭照佔位圖 `public/images/avatar.avif`、`public/images/avatar.webp`：256 × 256、純色圓底加姓名縮寫「HW」，顏色取自 tokens 的 accent（R6「佔位圖」）
- [X] T012 [P] 建立 `data/now.yml`：符合 data-model.md `NowItem.type`、`NowItem.text`、`NowItem.updatedAt`；內容向 Hannah 確認，確認前三類各一筆暫定資料
- [X] T013 [P] 建立 `data/services.yml`：6 筆，順序、`id`、`title`、`icon`、`action` 照 data-model.md「上線資料」表（`Service.*`）；職涯諮詢的 `url` 用 spec Clarifications 的 Google 表單網址；中英文 `description` 用 spec FR-10 表格的中文並擬英文
- [X] T014 [P] 建立 `data/travel.yml`：符合 data-model.md `TravelPlace.code`、`TravelPlace.cities`、`TravelPlace.links`；包含 `TW`；實際去過的國家與城市向 Hannah 索取，取得前只放 `TW` 與一筆暫定資料並在註解標示
- [X] T015 [P] 建立 `data/tags.yml`：符合 data-model.md `Tag.id`、`Tag.name`；先放 fixtures 文章會用到的標籤（例如 `vue`、`nuxt`、`a11y`）
- [X] T016 同步文件：`specs/001-site-shell/data-model.md` 的 Profile 表加 `bio`、改 `avatar` 說明（以 `specs/002-home/data-model.md` 的 Profile 為準）

### 共用函式

- [X] T017 [P] 撰寫 `tests/unit/now.test.ts`：`pickNowItems` 的案例依 data-model.md「選取規則」：同類多筆取 `NowItem.updatedAt` 最新、同日期取檔案中較前者、排序 reading → travel → learning、缺類別跳過、0 筆回傳空陣列
- [X] T018 [P] 撰寫 `tests/unit/travel.test.ts`：`countVisited` 的案例依 data-model.md「計算」：排除 `TW`、`HK` 與 `MO` 各算一個、只有 `TW` 時為 0
- [X] T019 [P] 建立 `app/utils/now.ts`：`pickNowItems(items: NowItem[]): NowItem[]`（contracts §6），讓 T017 通過
- [X] T020 [P] 建立 `app/utils/travel.ts`：`countVisited(places: TravelPlace[]): number`（contracts §6），讓 T018 通過
- [X] T021 [P] 建立 `app/composables/useNow.ts`、`app/composables/useServices.ts`、`app/composables/useTravel.ts`：讀 `#now`、`#services`、`#travel`，並提供依目前語系取 `Localized` 的 `pick()`，做法同 `app/composables/useProfile.ts`（contracts §6）
- [X] T022 修改 `app/composables/useAnalytics.ts`：`track()` 先在瀏覽器端觸發 `window.dispatchEvent(new CustomEvent('hannahtw:track', { detail: { event, props } }))`，伺服器端（`import.meta.server`）不做事；其他行為不變（contracts §5、R9）
- [X] T023 [P] 在 `locales/zh-TW.json`、`locales/en.json` 加入 data-model.md「介面文案」列出的所有 `home.*`、`post.external`、`common.newTab` 鍵；`now.*` 的文案照 data-model.md「泡泡文案」表；`home.travel.count` 用 vue-i18n 複數語法

### 測試骨架

- [X] T024 [P] 建立 `tests/fixtures/data/now.yml`：reading 兩筆（`updatedAt` 不同，較新那筆的書名要能和較舊那筆區分）、travel 一筆、learning 一筆（涵蓋 002-AC3、AC11）
- [X] T025 [P] 建立 `tests/fixtures/content/zh/blog/`：4 篇已發布（日期都不同；其中 1 篇有 `external`）+ 1 篇 `draft: true` 且日期最新；`tests/fixtures/content/en/blog/`：2 篇已發布。front matter 依 data-model.md `BlogPost.title`、`BlogPost.description`、`BlogPost.date`、`BlogPost.tags`、`BlogPost.draft`、`BlogPost.external`，`tags` 只用 `data/tags.yml` 的 `id`
- [X] T026 建立 `modules/e2e-fixtures.ts`：只在 `process.env.E2E_FIXTURES === '1'` 時用 `extendPages` 加入 `/__e2e/home/:variant` 路由，指向 `app/e2e/HomeVariant.vue`，並把 `/__e2e/home/now-single`、`/__e2e/home/now-empty`、`/__e2e/home/posts-empty` 加進 `nitro.prerender.routes`（contracts §7）；在 `nuxt.config.ts` 註冊
- [X] T027 修改 `playwright.config.ts`：`webServer.command` 前面加 `E2E_FIXTURES=1`
- [X] T028 修改 `.github/workflows/ci.yml`：`test` job 在 `pnpm lhci` 前加一步 `pnpm generate`（不帶 `E2E_FIXTURES`），讓 Lighthouse 量正式資料（R8）
- [X] T029 修改 `app/utils/lastUpdated.ts` 的 `latestUpdate`：來源以 `/` 結尾時，取對照表中所有以該字串開頭的檔案；並在 `tests/unit/lastUpdated.test.ts` 加案例（data-model.md「頁面內容來源」）

**Checkpoint**: `pnpm test:unit` 全過；`pnpm generate` 成功；故意改壞任一 `data/*.yml` 時建置失敗並指出欄位（quickstart §1）

---

## Phase 3: User Story 1 - 自我介紹與狀態泡泡（Priority: P1）🎯 MVP

**Goal**: 訪客打開首頁第一個畫面就知道 Hannah 是誰，泡泡輪播她最近在讀、去了、學的東西。

**Independent Test**: 375 × 667 開 `/`，第一個畫面看到大頭照、泡泡、H1、連結；泡泡每 4 秒換字；點「經歷」「聯絡」到對的地方。

### Tests for User Story 1 ⚠️

> 先寫測試並確認失敗，再實作。全部寫在 `tests/e2e/002-home.spec.ts`，測試名稱以驗收編號開頭；泡泡狀態用 contracts §2 的 `data-count`、`data-index`、`data-rotating` 判斷

- [X] T030 [P] [US1] 002-AC1：只在 `mobile` 專案執行；開 `/`，斷言大頭照、`h1`、補充說明、「經歷」「聯絡」連結的 `boundingBox` 底部都 ≤ 667
- [X] T031 [P] [US1] 002-AC2：點「經歷」→ 網址為 `/resume`；點「聯絡」→ `#contact` 進入視窗（`toBeInViewport`）；`/en` 版「經歷」連到 `/en/resume`
- [X] T032 [P] [US1] 002-AC3：`page.clock.install()` 後開 `/`，泡泡文字為 fixtures 中較新的 reading；`clock.runFor(4000)` 後為 travel，再 4000 後為 learning；斷言 `aria-live="polite"`；另測滑鼠移入泡泡後 `runFor(8000)` 文字不變、移開後恢復輪播，以及 `focus()` 泡泡時同樣暫停
- [X] T033 [P] [US1] 002-AC4：`page.emulateMedia({ reducedMotion: 'reduce' })` 後開 `/`，`data-rotating="false"`，`clock.runFor(12000)` 後仍是第一筆
- [X] T034 [P] [US1] 002-AC5：讀 `tests/fixtures/data/now.yml`，用 `pickNowItems` 算出第一筆，斷言建置輸出的 `/` HTML（`page.request.get('/')`，不執行 JS）中泡泡文字等於該筆的 `text.zh`，證明內容來自資料檔
- [X] T035 [P] [US1] 002-AC11：泡泡所有輪播項目（`runFor` 走完一輪）都不包含 fixtures 中較舊那筆 reading 的書名
- [X] ~~T036 [P] [US1] 002-AC12：`/__e2e/home/now-single` 泡泡 `data-count="1"`、`data-rotating="false"`，`runFor(8000)` 文字不變；`/__e2e/home/now-empty` 沒有 `[data-testid=status-bubble]`，但 `[data-testid=avatar-ring]` 存在~~（2026-12-31 隨 AC12 作廢刪除）

### Implementation for User Story 1

- [X] T037 [US1] 建立 `app/components/StatusBubble.vue`（R3、contracts §2）：props `items: NowItem[]`；0 筆不輸出；外層 `tabindex="0"`、`aria-label`＝`now.label`、`data-count`／`data-index`／`data-rotating`；內層 `<p aria-live="polite" aria-atomic="true">`，emoji 前綴 `aria-hidden`；文字用 `now.<type>` 帶入 `NowItem.text`（data-model.md）的目前語系值；`onMounted` 後筆數 ≥ 2 且非減少動態時每 4000 ms 換下一筆；`mouseenter`／`focusin` 清除計時器，`mouseleave`／`focusout` 重新開始；監聽 `matchMedia('(prefers-reduced-motion: reduce)')` 的 `change`；`onBeforeUnmount` 清除。樣式：`position: absolute` 固定左上、兩行 `line-clamp`、換字只用 `opacity` 過場（減少動態時無過場），只用 tokens
- [X] T038 [US1] 建立 `app/components/HomeIntro.vue`（R6、contracts §2）：props `items: NowItem[]`；`<section aria-labelledby="intro-title">`；`<picture>`（`<avatar>.avif`、`<avatar>.webp`）+ `<img width height fetchpriority="high" alt>`，`alt` 用 `home.avatarAlt` 帶入 `Profile.name`；外圈 `data-testid="avatar-ring"`，`conic-gradient` 從 `--color-accent` 到 `--color-warm`；放入 `StatusBubble`；`<h1 id="intro-title">` 為 `Profile.intro`、下方 `<p>` 為 `Profile.bio`（data-model.md）；「經歷 →」`NuxtLinkLocale to="/resume"`、「聯絡 →」`<a href="#contact">`；不放數字或推銷按鈕（FR-3）
- [X] T039 [US1] 在 `assets/css/base.css` 加 `@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth } }`（R6）
- [X] T040 [US1] 改寫 `app/pages/index.vue`：移除暫時內容；`definePageMeta({ contentSources: ['data/profile.yml', 'data/now.yml', 'data/services.yml', 'data/travel.yml', 'content/{locale}/blog/'] })`；用 `useNow()` + `pickNowItems` 取得泡泡資料並放入 `HomeIntro`
- [X] T041 [US1] 建立 `app/e2e/HomeVariant.vue`：依路由參數 `variant` 渲染 `HomeIntro`（`now-single` 傳 1 筆、`now-empty` 傳空陣列）或 `LatestPosts`（`posts-empty` 傳空陣列，US2 完成後才接上），資料寫死在檔案內

**Checkpoint**: T030～T036 通過；在 375 × 667 手動確認第一個畫面（quickstart §4）；`pnpm lhci` 首頁仍在 JS 預算內~~（2026-12-31 隨 AC12 作廢刪除）

---

## Phase 4: User Story 2 - 最新文章（Priority: P2）

**Goal**: 讀者一打開首頁就看到目前語系最新的文章，決定要不要讀下去。

**Independent Test**: fixtures 建置後，中文首頁顯示 3 篇（不含 draft，新到舊），英文首頁顯示 2 篇。

### Tests for User Story 2 ⚠️

- [X] T042 [P] [US2] 002-AC9：`/` 的 `[data-testid=post-item]` 剛好 3 個，標題順序等於 fixtures 中文已發布文章依 `date` 由新到舊的前 3 篇（draft 那篇不出現）；每筆有 `<time datetime>` 與標籤名稱（`data/tags.yml` 的 `name.zh`）；「看全部文章 →」連到 `/blog`；外部文章有「外部」標示、`target="_blank"`、`rel="noopener"`
- [X] T043 [P] [US2] 002-AC10：`/en` 剛好 2 篇、「看全部文章 →」連到 `/en/blog`；`/__e2e/home/posts-empty` 沒有 `posts-title` 區塊與「看全部文章」連結

### Implementation for User Story 2

- [X] T044 [US2] 修改 `content.config.ts`（R2）：定義 page collection `blog_zh`（`source: 'zh/blog/*.md'`）、`blog_en`（`source: 'en/blog/*.md'`），schema 依 data-model.md `BlogPost.title`、`BlogPost.description`、`BlogPost.date`、`BlogPost.tags`、`BlogPost.draft`（預設 false）、`BlogPost.external`（選填 URL）；`E2E_FIXTURES=1` 時 `source` 的 `cwd` 指向 `tests/fixtures/content`。查 Context7 確認 Nuxt Content 3.17 的 `defineCollection` 與 `cwd` 寫法
- [X] T045 [P] [US2] 建立 `app/components/PostListItem.vue`（contracts §3）：props `post`（`path`、`title`、`date`、`tags`、`external`）；`<li data-testid="post-item">`、`<h3>` 內的標題連結；有 `BlogPost.external` 時用 `ExternalLink` 並顯示 `post.external` 標示與 `common.newTab` 螢幕閱讀器文字，否則 `NuxtLinkLocale` 連到文章路徑；`<time datetime>` 用 `app/utils/lastUpdated.ts` 的 `isoDay`、`formatLastUpdated` 格式化；標籤用 `#tags` 的目前語系名稱，查不到時顯示 `id`
- [X] T046 [US2] 建立 `app/components/LatestPosts.vue`（contracts §1、§3）：props `posts`；0 篇整個不輸出；`<section aria-labelledby="posts-title">`、`<h2 id="posts-title">`、標題列右側「看全部文章 →」`NuxtLinkLocale to="/blog"`、`<ol>` 放 `PostListItem`
- [X] T047 [US2] 在 `app/pages/index.vue` 用 `useAsyncData` + `queryCollection(locale === 'en' ? 'blog_en' : 'blog_zh').where('draft', '=', false).order('date', 'DESC').limit(3).select('path', 'title', 'date', 'tags', 'external')` 取資料，放在 `HomeIntro` 之後；`useAsyncData` 的 key 包含語系
- [X] T048 [US2] 把 `app/e2e/HomeVariant.vue` 的 `posts-empty` 接上 `LatestPosts`
- [X] T049 [US2] 跑 `pnpm generate && pnpm lhci`，記錄 `/` 的 JS 大小；若超過預算，照 R2「待實作時確認」改用 server-only 元件或建置時虛擬模組，並把結果寫回 research R2

**Checkpoint**: T042、T043 通過；首頁 JS 仍在預算內

---

## Phase 5: User Story 3 - 提供的服務（Priority: P3）

**Goal**: 想合作的人知道可以找 Hannah 做哪些事，點卡片就能直接寫信或填表單。

**Independent Test**: 首頁 6 張卡片順序正確；點「講者與主持」開出帶主旨的 mailto；點「職涯諮詢」新分頁開表單；`/en` 主旨是英文。

### Tests for User Story 3 ⚠️

- [X] T050 [P] [US3] 在 `tests/unit/serviceCard.test.ts` 測卡片 href 產生：中文 `speaking-hosting` → `mailto:hanforwork896@gmail.com?subject=%E8%AC%9B%E8%80%85%E8%88%87%E4%B8%BB%E6%8C%81`；英文用 `Service.title.en`（data-model.md）且 `&` 被編碼
- [X] T051 [P] [US3] 002-AC6：`#services-title` 區塊內 6 張卡片的 `<h3>` 文字依序等於 `data/services.yml` 的 `title.zh`；`desktop` 專案斷言前三張 `boundingBox().y` 相同；`mobile` 專案斷言每張 `y` 都不同；「聊聊合作 →」`href="#contact"`
- [X] T052 [P] [US3] 002-AC7：中文首頁「講者與主持」卡片 `href` 等於 `mailto:hanforwork896@gmail.com?subject=` + `encodeURIComponent('講者與主持')`；點擊前用 `page.route` 或 `addInitScript` 避免真的開郵件程式；監聽 `hannahtw:track` 得到 `{ event: 'email_click', props: { source: 'service_card', topic: 'speaking-hosting' } }`
- [X] T053 [P] [US3] 002-AC8：「職涯諮詢」卡片 `href` 為 spec 的 Google 表單網址、`target="_blank"`、`rel` 包含 `noopener`；點擊時 `hannahtw:track` 收到 `career_form_click`（`source: 'home'`），用 `context.waitForEvent('page')` 確認開新分頁後關閉
- [X] T054 [P] [US3] 002-AC13：`/en` 的 `speaking-hosting` 卡片 `href` 主旨等於 `encodeURIComponent` 後的 `title.en`；點擊後事件 `topic` 為 `speaking-hosting`（與中文相同）

### Implementation for User Story 3

- [X] T056 [P] [US3] 建立 `public/icons/services.svg`：6 個 `<symbol>`，`id` 為 data-model.md `Service.icon` 的 6 個值，`viewBox="0 0 24 24"`，筆畫用 `currentColor`，不含任何色碼
- [X] T057 [US3] 建立 `app/components/ServiceCard.vue`（R4、contracts §4、§5）：props `service: Service`、`source: 'home' | 'about'`；整張卡片一個 `<a data-service-id>`，內含 `<svg aria-hidden="true"><use href="/icons/services.svg#<icon>">`、`<h3>`、說明；`Service.action`（data-model.md）為 `mailto` 時 `href = useMailto()(目前語系 Service.title)`，點擊 `track('email_click', { source: 'service_card', topic: Service.id })`；為 `url` 時用 `ExternalLink` 連到 `Service.url`、加 `common.newTab` 螢幕閱讀器文字，點擊 `track('career_form_click', { source })`；讓 T050 通過
- [X] T058 [US3] 建立 `app/components/ServicesSection.vue`：`<section aria-labelledby="services-title">`、`<h2 id="services-title">`、標題列右側「聊聊合作 →」`<a href="#contact">`、`<ul>` grid（< 768 px 1 欄、`md` 2 欄、`lg` 3 欄），依 `useServices()` 順序放 `ServiceCard source="home"`；放進 `app/pages/index.vue` 的最新文章之後

**Checkpoint**: T050～T055 通過；quickstart §5 手動確認事件

---

## Phase 6: User Story 4 - 旅行地圖模組（Priority: P4）

**Goal**: 建置時依 `data/travel.yml` 產生深淺兩張世界地圖 SVG（009 旅行足跡頁使用）。

**Independent Test**: 建置後 `.output/public/images/` 有深淺兩張地圖。

### Tests for User Story 4 ⚠️

- [X] T060 [P] [US4] 在 `tests/unit/travelMap.test.ts` 測 `modules/travel-map.ts` 匯出的 `renderTravelMap(places, colors)`：去過的國家 path 用 visited 色、`TW` 用 home 色、其餘用 unvisited 色；`HK`、`MO` 以 `<circle>` 標示；輸出不含 `tokens.css` 以外的色碼；長度 ≤ 40 KB

### Implementation for User Story 4

- [X] T062 [US4] 建立 `modules/travel-map.ts`（R5）：匯出 `renderTravelMap`；`setup` 從 `assets/css/tokens.css` 解析深色（`@theme`）與淺色（`[data-theme="light"]`）的 `--color-map-visited`、`--color-map-home`、`--color-map-unvisited`、`--color-map-stroke`；用 `world-atlas/countries-110m.json` + `topojson-client` + `d3-geo` 的 `geoEqualEarth` 繪製寬 640 px 的 SVG，座標四捨五入到 0.1；`TravelPlace.code`（data-model.md）用 `i18n-iso-countries` 的 `alpha2ToNumeric` 對應 world-atlas 的 id；110m 圖中沒有或面積過小的地區（至少 `SG`、`HK`、`MO`）用 `countries-50m.json` 的 `geoCentroid` 畫圓點；產生 `travel-map-dark.svg`、`travel-map-light.svg` 到建置輸出的 `/images/`（用 `nitro.publicAssets` 指向 `.nuxt` 內的產出目錄）；在 `nuxt.config.ts` 註冊；讓 T060 通過

**Checkpoint**: T060 通過；quickstart §2 的地圖檔存在；四個故事都完成

---

## Phase 7: Polish & Cross-Cutting

**Purpose**: 跨故事的品質檢查

- [X] T065 [P] 在 `tests/e2e/a11y.spec.ts` 加入 `/` 與 `/en`（001 已包含，確認深淺色都通過），深色、淺色各掃一次，0 個 critical 或 serious
- [X] T066 [P] 在 `tests/e2e/002-home.spec.ts` 加結構測試：整頁只有一個 `h1`；區塊順序依 contracts §1（intro → posts → services）
- [X] T067 [P] 確認 `lighthouserc.json` 的 `url` 已包含 `http://localhost/` 與 `http://localhost/en`（已有，確認即可）；跑 `pnpm generate && pnpm lhci`，四項 ≥ 95、JS ≤ 153,600；把最終數字寫進 research R7
- [X] T068 依 `specs/002-home/quickstart.md` 從頭跑一次所有檢查（§1 資料驗證、§2 正式建置沒有 `/__e2e/`、§4 手動檢查、§5 事件），確認全部符合預期
- [X] T069 [P] 更新 `docs/tech-spec.md` 第 2 節目錄樹：`modules/` 加 `site-data.ts`、`travel-map.ts`、`e2e-fixtures.ts`；`public/` 加 `icons/services.svg`
- [X] T070 列出需要 Hannah 提供或確認的內容並回報：大頭照正式檔、`profile.yml` 的 `intro`／`bio`、`now.yml`、`travel.yml` 實際旅行資料、`services.yml` 英文 `description`


---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**：沒有前置；T002 → T003 → T004 → T005 依序
- **Foundational（Phase 2）**：依賴 Setup；**擋住所有故事**
- **US1～US4（Phase 3～6）**：都只依賴 Foundational，彼此大致獨立，建議依序（P1 → P4）
- **Polish（Phase 7）**：依賴所有故事完成

### 故事之間的小依賴

- 前三個故事都會改 `app/pages/index.vue`（T040、T047、T058）：同一個檔案，不能平行改
- US1 的 T041（`HomeVariant.vue`）先只接 `HomeIntro`；US2 的 T048 再接 `LatestPosts`
- 每個故事做完都要跑一次 `pnpm lhci` 看 JS 預算（R7）

### 故事內部順序

- 測試 → 資料／函式 → 元件 → 放進 `index.vue`
- 標 [P] 的任務檔案不同，可平行；E2E 測試雖然都在 `tests/e2e/002-home.spec.ts`，但各自是獨立的 `test()`，可以分開寫完再合併

## Implementation Strategy

### MVP First（只做 US1）

1. Phase 1 Setup（先騰出 JS 預算）→ Phase 2 Foundational
2. Phase 3 US1 自我介紹與狀態泡泡
3. **停下來驗證**：002-AC1～AC5、AC11、AC12 通過，Lighthouse 仍 ≥ 95，可以部署一個「只有自我介紹」的首頁

### Incremental Delivery

1. Setup + Foundational → 資料驗證與測試骨架就緒
2. + US1 → 首頁第一個畫面完成
3. + US2 → 最新文章（004 之前文章數可能是 0，區塊自動隱藏）
4. + US3 → 服務卡片，可以收到合作邀約
5. + US4 → 旅行地圖模組
6. Polish → 無障礙、Lighthouse、quickstart 全過，002 完成

`pnpm spec:status` 會依 `tasks.md` 的勾選數顯示 002 的進度。

---

# 2026-12-30 改版：服務視窗與「關於我 →」

**依據**：spec Clarifications Session 2026-12-30、FR-2、FR-10～FR-15c、002-AC1、AC2、AC7、AC8、AC13～AC18；research R10～R16；contracts §2、§4、§5。上面 T001～T070 是初版，已全部完成，不重做。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US5 | 服務視窗：看細節與實績，再決定要不要聯絡 | 故事 3；FR-10～FR-15c；002-AC7、AC8、AC13～AC18 |
| US6 | 首頁「關於我 →」 | FR-2；002-AC1、AC2；research R16 |

## Phase 8: Setup（JS 基準）

- [X] T071 跑 `pnpm generate && pnpm lhci`，把 `/`、`/about` 目前的 `resource-summary:script:size` 寫進 `specs/002-home/research.md` R11 的「現況」下方，當作比較基準

## Phase 9: Foundational（`services.yml` 新欄位）

**⚠️ US5 的視窗內容依賴這一段。**

- [X] T072 [P] 在 `tests/unit/siteData.test.ts` 的 `validateServices` 區塊先寫會失敗的測試：`details` 少於 2 點或多於 5 點、單點超過字數、`proofs` 超過 5 點、`proofs[i].text` 缺語系或超過字數、`proofs[i].url` 不是 `https://` 都報錯，錯誤訊息含 `data/services.yml [i].details` 或 `[i].proofs[j].url`；沒有 `proofs` 欄位不報錯（data-model.md `Service.details`、`Service.proofs`、`Proof.text`、`Proof.url`）
- [X] T073 在 `modules/site-data.ts` 的 `Service` 型別加 `details: Localized[]`、`proofs?: Proof[]`，新增 `Proof` 型別；`validateServices()` 依 data-model.md `Service.details`、`Service.proofs`、`Proof.text`、`Proof.url` 加檢查，讓 T072 通過
- [X] T074 在 `data/services.yml` 每張卡片加佔位的 `details`（2 點）與 `proofs`（1 點，`speaking-hosting` 那點附一個 `https://` 連結），檔頭註解寫「details、proofs 待 Hannah 提供」；`pnpm generate` 通過
- [X] T075 [P] 在 `locales/zh-TW.json`、`locales/en.json` 加 `services.dialog.details`、`services.dialog.proofs`、`services.dialog.email`、`services.dialog.form`、`services.dialog.close`（文案見 data-model.md「介面文案」）

## Phase 10: User Story 5 - 服務視窗（Priority: P1）🎯

**Goal**：點服務卡片開視窗，看說明、服務內容、經驗與實績，再從視窗底部聯絡。

**Independent Test**：002-AC7、AC8、AC13～AC18 與 003-AC4 通過；`/` 的 JS 仍符合 Lighthouse CI 斷言。

### 測試（先寫、先確認失敗）

- [X] T076 [US5] 在 `tests/e2e/helpers.ts` 加 `openServiceDialog(page, id)`：先 `gotoHydrated`（app 本體已 hydrate，服務區塊是延遲 hydrate，不在這個判斷裡），再點 `[data-service-id="<id>"]`，等 `[data-testid="service-dialog"]` 可見後回傳；T077～T082 開視窗一律用它，不自己等服務區塊 hydrate（research R11）
- [X] T076a [P] [US5] 在 `tests/e2e/002-home.spec.ts` 改寫 `002-AC7`、`002-AC8`、`002-AC13`：先點卡片開視窗，再點 `[data-testid="service-cta"]`；斷言 mailto `href`、表單新分頁與 `rel="noopener"`、`email_click`／`career_form_click` 事件（helpers 的 `hannahtw:track` 紀錄）
- [X] T077 [P] [US5] 在 `tests/e2e/002-home.spec.ts` 加 `002-AC14`：每張卡片點開後 `[data-testid="service-dialog"]` 的 `data-service-id` 正確、標題是卡片名稱、內容順序依 contracts §4、送出一次 `service_open`（`source: "home"`）、只點卡片時沒有新分頁也沒有 `email_click`
- [X] T078 [P] [US5] 在 `tests/e2e/002-home.spec.ts` 加 `002-AC15`：1280 × 800 時左右、上下留白差 ≤ 1 px；375 × 667 時下緣距底部 0、寬度等於視窗寬、高度 ≤ 567 px；用 `/__e2e/home/services-long`（T084）確認內容區可捲、捲到底時 `service-cta` 仍在畫面內
- [X] T079 [P] [US5] 在 `tests/e2e/002-home.spec.ts` 加 `002-AC16`：Esc、× 、點背景各關一次，焦點回到觸發的卡片；開著時連按 Tab 焦點都在視窗內；開著時 `mouse.wheel` 後 `window.scrollY` 不變；點聯絡按鈕後視窗仍開著（FR-15b）
- [X] T080 [P] [US5] 在 `tests/e2e/002-home.spec.ts` 加 `002-AC17`：`/__e2e/home/services-no-proofs`（T084）沒有「經驗與實績」小標與 `[data-testid="service-proofs"]`；首頁 `speaking-hosting` 的 proof 連結 `target="_blank"`、`rel="noopener"`、含「（在新分頁開啟）」
- [X] T081 [P] [US5] 在 `tests/e2e/002-home.spec.ts` 加 `002-AC18`：`emulateMedia({ reducedMotion: "reduce" })` 後開視窗，視窗元素的 `transition-duration`、`animation-duration` 計算值為 `0s`
- [X] T082 [P] [US5] 在 `tests/e2e/003-about.spec.ts` 改寫 `003-AC4`：先開視窗再點聯絡按鈕；`service_open`、`career_form_click` 的 `source` 是 `about`

### 實作

- [X] T083 [US5] 新增 `app/components/ServiceDialog.vue`（contracts §4「服務視窗」）：Reka `DialogRoot`／`DialogPortal`／`DialogOverlay`／`DialogContent`／`DialogTitle`／`DialogDescription`／`DialogClose`；props `service`、`source`、`v-model:open`；內容依 FR-15a（`details`、`proofs` 用 `ExternalLink`，0 筆時不輸出小標與清單）；聯絡按鈕用 `serviceHref()`（`app/utils/service.ts`，不改），mailto 送 `email_click`、表單送 `career_form_click`，加 `ph-sensitive`；flex 直排、只有中間內容區捲動；< 768 px 抽屜（`max-h-[85dvh]`、貼底、上方圓角）、≥ 768 px 置中 `max-w-lg`；`motion-safe:` 動畫開 200 ms、關 150 ms（research R13）；開啟時送 `service_open`
- [X] T084 [US5] 在 `modules/e2e-fixtures.ts` 的 `home` 加 `services-no-proofs`、`services-long`；`app/e2e/HomeVariant.vue` 這兩個 variant 直接渲染開著的 `ServiceDialog`，資料分別是沒有 `proofs` 的卡片、`details` 與 `proofs` 各 5 點且文字較長的卡片
- [X] T085 [US5] 改 `app/components/ServiceCard.vue`：整張改成 `<button type="button" aria-haspopup="dialog" :data-service-id>`，emit `open`；移除 `href`、`ExternalLink`、`track()`、`ph-sensitive` 與 `source` prop（contracts §6，research R10）；hover 樣式不變
- [X] T086 [US5] 改 `app/components/ServicesSection.vue`：記住目前選到的服務與開關狀態，接 ServiceCard 的 `open`；放一個 `<LazyServiceDialog>`，`v-if` 在第一次開啟後才成立
- [X] T087 [US5] 在 `app/pages/index.vue`、`app/pages/about.vue` 改成 `<LazyServicesSection hydrate-on-interaction …>`（props 不變，research R11）。`about.vue` 只改這一行；003 tasks 重排 `about.vue` 時必須在這個任務之後，並保留這個寫法
- [X] T088 [US5] 跑 `pnpm test:e2e -g "002-AC(7|8|1[3-8])|003-AC4"` 全部通過；跑 `pnpm generate && pnpm lhci`，把 `/`、`/about` 的 JS 寫進 research R11；超過斷言或第一下點擊沒開視窗時改走 R11 的備案並回報

## Phase 11: User Story 6 - 首頁「關於我 →」（Priority: P2）

**Goal**：首頁的經歷連結改成關於我。

**Independent Test**：002-AC1、AC2 通過。

- [X] T089 [P] [US6] 在 `tests/e2e/002-home.spec.ts` 改寫 `002-AC1`（第一個畫面內有「關於我」連結）與 `002-AC2`（點「關於我」到 `/about`，`/en` 到 `/en/about`）
- [X] T090 [US6] 改 `app/components/HomeIntro.vue`：`NuxtLinkLocale to="/about"`，文案 `home.intro.about`；`locales/zh-TW.json`、`en.json` 新增 `home.intro.about`（「關於我 →」／「About →」）。**不刪** `home.intro.resume`：`about.vue` 頭部還在用，由 003 tasks 移除頭部連結時一起刪

## Phase 12: Polish

- [X] T091 [P] 在 `tests/e2e/a11y.spec.ts` 加一個情境：首頁打開「講者與主持」視窗後跑 axe，深色、淺色各一次，0 個 critical 或 serious
- [X] T092 [P] 更新 `docs/tech-spec.md`：元件清單加 `ServiceDialog`；第 7 節事件表加 `service_open`
- [ ] T093 依 `specs/002-home/quickstart.md` 跑 §1 資料驗證（新增的 `details`、`proofs` 兩列）、§4 手動檢查（服務視窗、關閉、減少動態）、§5 事件
- [X] T094 列出待 Hannah 提供的內容並回報：每張卡片的 `details`、`proofs` 真實文字（含英文）

## Dependencies（2026-12-30 改版）

- T071 → T072～T075（Foundational）→ US5、US6
- US5：T076 → T076a～T082 先寫 → T083、T084 → T085 → T086 → T087 → T088
- US6 只依賴 Foundational 的 locales（T075 之後可做），和 US5 獨立；`home.intro.resume` 由 003 tasks 刪除
- 003 tasks 依賴 T085～T087（003-AC4 用到服務視窗；`about.vue` 的改動排在 T087 之後）
- Polish 依賴 US5、US6

## Implementation Strategy（2026-12-30 改版）

1. T071 先記下 JS 基準。
2. Foundational → US5（MVP：服務視窗可用、JS 沒爆）→ **停下來驗證** 002-AC7、AC8、AC13～AC18、003-AC4 與 LHCI。
3. US6 → Polish。

## Phase 13: Convergence

- [X] T095 讓 `tests/e2e/a11y.spec.ts` 的首頁掃描穩定：axe 前等 StatusBubble 淡入淡出結束（`getAnimations()` 全部 `finished`），避免量到半透明文字而偶發 `color-contrast: .bubble-text` per Constitution II (partial)
