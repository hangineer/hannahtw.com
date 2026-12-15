---

description: "Task list for 002 首頁"
---

# Tasks: 002 首頁

**Input**: Design documents from `specs/002-home/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/ui-contract.md、quickstart.md

**Tests**: 需要。憲章 V 規定每條驗收標準都要有同名的 Playwright 測試，SDD-README 規定先寫測試再寫程式。測試任務放在各故事的實作任務之前，先確認會失敗。

**Organization**: 依使用者故事分組。spec 有 3 個故事，加上「目標」裡的「知道 Hannah 是誰」。第一個畫面是自我介紹（002-AC1），所以把它排成 MVP；旅行足跡預覽沒有對應的故事，另立 US4。

| 標籤 | 內容 | 對應 |
|---|---|---|
| US1 | 自我介紹與狀態泡泡：知道 Hannah 是誰、最近在做什麼 | 目標 + 故事 2；FR-1～8；002-AC1～AC5、AC11、AC12 |
| US2 | 最新文章 | 故事 1；FR-9；002-AC9、AC10 |
| US3 | 提供的服務：寫信給 Hannah | 故事 3；FR-10～14；002-AC6～AC8、AC13 |
| US4 | 旅行足跡預覽 | FR-15、FR-16（spec 沒有 AC，仍寫 E2E） |

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可平行（不同檔案、不依賴未完成的任務）
- **[Story]**: 所屬故事（US1～US4）
- 路徑依 plan.md「Source Code」：程式碼在 `app/`，本地模組在 `modules/`，資料在 `data/`、`content/`、`locales/`，測試在 `tests/`
- 設計依據的編號：R1～R10 = research.md；§1～§8 = contracts/ui-contract.md

---

## Phase 1: Setup（依賴與 JS 預算）

**Purpose**: 安裝建置時專用的套件，並先騰出首頁 JS 預算（R8、R10）。**R8 沒做完，後面加任何首頁內容都會讓 Lighthouse CI 失敗。**

- [X] T001 在 `package.json` 的 devDependencies 加入 `d3-geo@^3.1.2`、`topojson-client@^3.1.0`、`world-atlas@^2.0.2`、`i18n-iso-countries@^7.14.0`，以及 `@types/d3-geo`、`@types/topojson-client`，執行 `pnpm install` 更新 `pnpm-lock.yaml`（R10）
- [X] T002 先記錄基準：`pnpm generate && pnpm lhci`，把 `/` 的 `resource-summary:script:size` 寫在 `specs/002-home/research.md` R8 的「現況」下方
- [X] T003 把 `app/components/AppHeader.vue` 裡的 `MobileMenu`、`LocaleSwitcher` 改成 `<LazyMobileMenu hydrate-on-interaction>`、`<LazyLocaleSwitcher hydrate-on-interaction>`，讓 Reka UI 的 Dialog、DropdownMenu 與 floating-ui 移出入口 chunk（R8 第 1 點）；001 的 E2E（`tests/e2e/001-site-shell.spec.ts` 的 001-AC2、`tests/e2e/focus.spec.ts`）要仍然通過
- [X] T004 確認 vue-i18n 只打包 runtime：檢查 `.output/public/_nuxt/` 的入口 chunk 沒有 message compiler；若有，在 `nuxt.config.ts` 的 `i18n` 調整成只用預先編譯的訊息（R8 第 2 點）
- [X] T005 重跑 `pnpm generate && pnpm lhci`，把 T003、T004 後 `/` 的 JS 大小寫進 research R8；若仍 ≥ 145,000 bytes（剩不到 5%），停下來回報，改走 R8 的備案（需要先改 001 spec）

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
- [X] T018 [P] 撰寫 `tests/unit/travel.test.ts`：`countVisited` 的案例依 data-model.md「計算」：排除 `TW`、`HK` 與 `MO` 各算一個、只有 `TW` 時為 0；另斷言 `TRAVEL_LINK === '/about#life'`
- [X] T019 [P] 建立 `app/utils/now.ts`：`pickNowItems(items: NowItem[]): NowItem[]`（contracts §7），讓 T017 通過
- [X] T020 [P] 建立 `app/utils/travel.ts`：`countVisited(places: TravelPlace[]): number` 與 `export const TRAVEL_LINK = '/about#life'`（註解寫「V1.1 改成 /life」）（contracts §7），讓 T018 通過
- [X] T021 [P] 建立 `app/composables/useNow.ts`、`app/composables/useServices.ts`、`app/composables/useTravel.ts`：讀 `#now`、`#services`、`#travel`，並提供依目前語系取 `Localized` 的 `pick()`，做法同 `app/composables/useProfile.ts`（contracts §7）
- [X] T022 修改 `app/composables/useAnalytics.ts`：`track()` 先在瀏覽器端觸發 `window.dispatchEvent(new CustomEvent('hannahtw:track', { detail: { event, props } }))`，伺服器端（`import.meta.server`）不做事；其他行為不變（contracts §5、R9）
- [X] T023 [P] 在 `locales/zh-TW.json`、`locales/en.json` 加入 data-model.md「介面文案」列出的所有 `home.*`、`post.external`、`common.newTab` 鍵；`home.now.*` 的文案照 data-model.md「泡泡文案」表；`home.travel.count` 用 vue-i18n 複數語法

### 測試骨架

- [X] T024 [P] 建立 `tests/fixtures/data/now.yml`：reading 兩筆（`updatedAt` 不同，較新那筆的書名要能和較舊那筆區分）、travel 一筆、learning 一筆（涵蓋 002-AC3、AC11）
- [X] T025 [P] 建立 `tests/fixtures/content/zh/blog/`：4 篇已發布（日期都不同；其中 1 篇有 `external`）+ 1 篇 `draft: true` 且日期最新；`tests/fixtures/content/en/blog/`：2 篇已發布。front matter 依 data-model.md `BlogPost.title`、`BlogPost.description`、`BlogPost.date`、`BlogPost.tags`、`BlogPost.draft`、`BlogPost.external`，`tags` 只用 `data/tags.yml` 的 `id`
- [X] T026 建立 `modules/e2e-fixtures.ts`：只在 `process.env.E2E_FIXTURES === '1'` 時用 `extendPages` 加入 `/__e2e/home/:variant` 路由，指向 `app/e2e/HomeVariant.vue`，並把 `/__e2e/home/now-single`、`/__e2e/home/now-empty`、`/__e2e/home/posts-empty` 加進 `nitro.prerender.routes`（contracts §8）；在 `nuxt.config.ts` 註冊
- [X] T027 修改 `playwright.config.ts`：`webServer.command` 前面加 `E2E_FIXTURES=1`
- [X] T028 修改 `.github/workflows/ci.yml`：`test` job 在 `pnpm lhci` 前加一步 `pnpm generate`（不帶 `E2E_FIXTURES`），讓 Lighthouse 量正式資料（R9）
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
- [X] T036 [P] [US1] 002-AC12：`/__e2e/home/now-single` 泡泡 `data-count="1"`、`data-rotating="false"`，`runFor(8000)` 文字不變；`/__e2e/home/now-empty` 沒有 `[data-testid=status-bubble]`，但 `[data-testid=avatar-ring]` 存在

### Implementation for User Story 1

- [X] T037 [US1] 建立 `app/components/StatusBubble.vue`（R3、contracts §2）：props `items: NowItem[]`；0 筆不輸出；外層 `tabindex="0"`、`aria-label`＝`home.now.label`、`data-count`／`data-index`／`data-rotating`；內層 `<p aria-live="polite" aria-atomic="true">`，emoji 前綴 `aria-hidden`；文字用 `home.now.<type>` 帶入 `NowItem.text`（data-model.md）的目前語系值；`onMounted` 後筆數 ≥ 2 且非減少動態時每 4000 ms 換下一筆；`mouseenter`／`focusin` 清除計時器，`mouseleave`／`focusout` 重新開始；監聽 `matchMedia('(prefers-reduced-motion: reduce)')` 的 `change`；`onBeforeUnmount` 清除。樣式：`position: absolute` 固定左上、兩行 `line-clamp`、換字只用 `opacity` 過場（減少動態時無過場），只用 tokens
- [X] T038 [US1] 建立 `app/components/HomeIntro.vue`（R6、contracts §2）：props `items: NowItem[]`；`<section aria-labelledby="intro-title">`；`<picture>`（`<avatar>.avif`、`<avatar>.webp`）+ `<img width height fetchpriority="high" alt>`，`alt` 用 `home.avatarAlt` 帶入 `Profile.name`；外圈 `data-testid="avatar-ring"`，`conic-gradient` 從 `--color-accent` 到 `--color-warm`；放入 `StatusBubble`；`<h1 id="intro-title">` 為 `Profile.intro`、下方 `<p>` 為 `Profile.bio`（data-model.md）；「經歷 →」`NuxtLinkLocale to="/resume"`、「聯絡 →」`<a href="#contact">`；不放數字或推銷按鈕（FR-3）
- [X] T039 [US1] 在 `assets/css/base.css` 加 `@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth } }`（R6）
- [X] T040 [US1] 改寫 `app/pages/index.vue`：移除暫時內容；`definePageMeta({ contentSources: ['data/profile.yml', 'data/now.yml', 'data/services.yml', 'data/travel.yml', 'content/{locale}/blog/'] })`；用 `useNow()` + `pickNowItems` 取得泡泡資料並放入 `HomeIntro`
- [X] T041 [US1] 建立 `app/e2e/HomeVariant.vue`：依路由參數 `variant` 渲染 `HomeIntro`（`now-single` 傳 1 筆、`now-empty` 傳空陣列）或 `LatestPosts`（`posts-empty` 傳空陣列，US2 完成後才接上），資料寫死在檔案內

**Checkpoint**: T030～T036 通過；在 375 × 667 手動確認第一個畫面（quickstart §4）；`pnpm lhci` 首頁仍在 JS 預算內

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
- [X] T055 ~~[P] [US3] 結尾邀請（FR-17，無 AC 編號，測試名稱用 `002-FR17`）：`#closing-title` 區塊有 `home.closing` 文字與 `href="mailto:hanforwork896@gmail.com"` 連結；點擊收到 `email_click`（`source: 'home_closing'`）~~（2026-12-15 移除結尾邀請，見 T071）

### Implementation for User Story 3

- [X] T056 [P] [US3] 建立 `public/icons/services.svg`：6 個 `<symbol>`，`id` 為 data-model.md `Service.icon` 的 6 個值，`viewBox="0 0 24 24"`，筆畫用 `currentColor`，不含任何色碼
- [X] T057 [US3] 建立 `app/components/ServiceCard.vue`（R4、contracts §4、§5）：props `service: Service`、`source: 'home' | 'about'`；整張卡片一個 `<a data-service-id>`，內含 `<svg aria-hidden="true"><use href="/icons/services.svg#<icon>">`、`<h3>`、說明；`Service.action`（data-model.md）為 `mailto` 時 `href = useMailto()(目前語系 Service.title)`，點擊 `track('email_click', { source: 'service_card', topic: Service.id })`；為 `url` 時用 `ExternalLink` 連到 `Service.url`、加 `common.newTab` 螢幕閱讀器文字，點擊 `track('career_form_click', { source })`；讓 T050 通過
- [X] T058 [US3] 建立 `app/components/ServicesSection.vue`：`<section aria-labelledby="services-title">`、`<h2 id="services-title">`、標題列右側「聊聊合作 →」`<a href="#contact">`、`<ul>` grid（< 768 px 1 欄、`md` 2 欄、`lg` 3 欄），依 `useServices()` 順序放 `ServiceCard source="home"`；放進 `app/pages/index.vue` 的最新文章之後
- [X] T059 ~~[US3] 建立 `app/components/HomeClosing.vue`（R7、contracts §7）：`<section aria-labelledby="closing-title">`、視覺隱藏的 `<h2 id="closing-title">`、`home.closing` 文案、`useMailto()()` 的 Email 連結，點擊 `track('email_click', { source: 'home_closing' })`；放在 `app/pages/index.vue` 最後~~（2026-12-15 移除結尾邀請，見 T071）

**Checkpoint**: T050～T055 通過；quickstart §5 手動確認事件

---

## Phase 6: User Story 4 - 旅行足跡預覽（Priority: P4）

**Goal**: 首頁有一張世界地圖縮圖與「去過 N 個國家／地區」。（原本連到關於我的「工作之外」，2026-12-15 改成 V1.1 前不連出去，見 Phase 9）

**Independent Test**: 建置後 `.output/public/images/` 有深淺兩張地圖；首頁 N 等於 `countVisited(data/travel.yml)`；切換主題時換圖。

### Tests for User Story 4 ⚠️

- [X] T060 [P] [US4] 在 `tests/unit/travelMap.test.ts` 測 `modules/travel-map.ts` 匯出的 `renderTravelMap(places, colors)`：去過的國家 path 用 visited 色、`TW` 用 home 色、其餘用 unvisited 色；`HK`、`MO` 以 `<circle>` 標示；輸出不含 `tokens.css` 以外的色碼；長度 ≤ 40 KB
- [X] T061 [P] [US4] 在 `tests/e2e/002-home.spec.ts` 加 `002-FR15 旅行足跡預覽`：連結文字包含 `countVisited(data/travel.yml)` 的數字、`href` 為 `/about#life`（`/en` 為 `/en/about#life`）；深色時 `travel-map-dark.svg` 可見、淺色主題（`localStorage` 設 `hannahtw:theme=light` 後重新整理）時 `travel-map-light.svg` 可見；兩張 `<img>` 都有 `loading="lazy"` 與 `alt`

### Implementation for User Story 4

- [X] T062 [US4] 建立 `modules/travel-map.ts`（R5）：匯出 `renderTravelMap`；`setup` 從 `assets/css/tokens.css` 解析深色（`@theme`）與淺色（`[data-theme="light"]`）的 `--color-map-visited`、`--color-map-home`、`--color-map-unvisited`、`--color-map-stroke`；用 `world-atlas/countries-110m.json` + `topojson-client` + `d3-geo` 的 `geoEqualEarth` 繪製寬 640 px 的 SVG，座標四捨五入到 0.1；`TravelPlace.code`（data-model.md）用 `i18n-iso-countries` 的 `alpha2ToNumeric` 對應 world-atlas 的 id；110m 圖中沒有或面積過小的地區（至少 `SG`、`HK`、`MO`）用 `countries-50m.json` 的 `geoCentroid` 畫圓點；產生 `travel-map-dark.svg`、`travel-map-light.svg` 到建置輸出的 `/images/`（用 `nitro.publicAssets` 指向 `.nuxt` 內的產出目錄）；在 `nuxt.config.ts` 註冊；讓 T060 通過
- [X] T063 [US4] 建立 `app/components/TravelPreview.vue`（contracts §6）：`countVisited` 為 0 時整個不輸出（spec FR-15）；`<section aria-labelledby="travel-title">`、`<h2 id="travel-title">`、標題列右側 `NuxtLinkLocale :to="TRAVEL_LINK"` 文字為 `home.travel.count`（帶入 N）；兩張 `<img loading="lazy" width height alt>`，用 CSS `[data-theme="light"]` 切換 `display: none`；放進 `app/pages/index.vue` 的服務區塊之後
- [X] T064 [US4] 在 `specs/003-about/spec.md` 的 FR-6 補一句「工作之外區塊的 `id` 為 `life`（002 首頁連結到 `/about#life`，見 002 contracts §6）」，讓 003 plan 遵守

**Checkpoint**: T060、T061 通過；quickstart §2 的地圖檔存在；四個故事都完成

---

## Phase 7: Polish & Cross-Cutting

**Purpose**: 跨故事的品質檢查

- [X] T065 [P] 在 `tests/e2e/a11y.spec.ts` 加入 `/` 與 `/en`（001 已包含，確認深淺色都通過），深色、淺色各掃一次，0 個 critical 或 serious
- [X] T066 [P] 在 `tests/e2e/002-home.spec.ts` 加結構測試：整頁只有一個 `h1`；區塊順序依 contracts §1（intro → posts → services → travel）
- [X] T067 [P] 確認 `lighthouserc.json` 的 `url` 已包含 `http://localhost/` 與 `http://localhost/en`（已有，確認即可）；跑 `pnpm generate && pnpm lhci`，四項 ≥ 95、JS ≤ 153,600；把最終數字寫進 research R8
- [X] T068 依 `specs/002-home/quickstart.md` 從頭跑一次所有檢查（§1 資料驗證、§2 正式建置沒有 `/__e2e/`、§4 手動檢查、§5 事件），確認全部符合預期
- [X] T069 [P] 更新 `docs/tech-spec.md` 第 2 節目錄樹：`modules/` 加 `site-data.ts`、`travel-map.ts`、`e2e-fixtures.ts`；`public/` 加 `icons/services.svg`
- [X] T070 列出需要 Hannah 提供或確認的內容並回報：大頭照正式檔、`profile.yml` 的 `intro`／`bio`、`now.yml`、`travel.yml` 實際旅行資料、`services.yml` 英文 `description`


---

## Phase 8: 需求變更 - 移除結尾邀請（2026-12-15）

**Purpose**: 結尾邀請和頁尾聯絡區的文字、Email 連結重複，Hannah 決定移除。spec（FR-17、頁面結構）、003 spec FR-11、tech-spec 第 7 節、plan、research R7、contracts、data-model 已先更新。

- [X] T071 刪除 `app/components/HomeClosing.vue`，並從 `app/pages/index.vue` 移除 `<HomeClosing />` 與頁首註解裡的「結尾邀請」
- [X] T072 [P] 從 `locales/zh-TW.json`、`locales/en.json` 刪除 `home.closing`、`home.closingTitle`
- [X] T073 [P] 從 `tests/e2e/002-home.spec.ts` 刪除 `002-FR17` 測試，US3 區塊標題改為「提供的服務」，頁面結構測試的區塊順序拿掉 `closing-title`
- [X] T074 跑 lint、typecheck、單元測試、全部 E2E 確認通過

---

## Phase 9: 需求變更 - 旅行足跡 V1.1 前不連出去（2026-12-15）

**Purpose**: 首頁連到 `/about#life` 和關於我頁的旅行預覽重複，改成和 003 FR-7 一樣，V1.1 前是純文字。spec（002 FR-15、FR-16、003 FR-6、FR-7）、contracts §6、§7、research R5、data-model、quickstart 已先更新。

- [X] T075 [P] `tests/unit/travel.test.ts`：斷言改成 `TRAVEL_LINK === null`
- [X] T076 [P] `tests/e2e/002-home.spec.ts` 的 `002-FR15`：國家數是純文字（區塊內沒有連結、文字為「去過 N 個國家／地區」不含「→」），英文版同樣不是連結；地圖與主題切換的檢查不變
- [X] T077 `app/utils/travel.ts`：`TRAVEL_LINK` 改成 `null`（型別 `string | null`），註解寫「V1.1 改成 "/life"」
- [X] T078 `app/components/TravelPreview.vue`：`TRAVEL_LINK` 為 `null` 時用 `<p>` 顯示國家數；有值時才用 `NuxtLinkLocale` 並在文字後加「→」；同步改元件開頭的註解
- [X] T079 [P] `locales/zh-TW.json`、`locales/en.json`：`home.travel.count` 拿掉「→」（data-model.md「計算」）
- [X] T080 跑 lint、typecheck、單元測試、全部 E2E 確認通過
---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup（Phase 1）**：沒有前置；T002 → T003 → T004 → T005 依序
- **Foundational（Phase 2）**：依賴 Setup；**擋住所有故事**
- **US1～US4（Phase 3～6）**：都只依賴 Foundational，彼此大致獨立，建議依序（P1 → P4）
- **Polish（Phase 7）**：依賴所有故事完成

### 故事之間的小依賴

- 四個故事都會改 `app/pages/index.vue`（T040、T047、T058、T059、T063）：同一個檔案，不能平行改
- US1 的 T041（`HomeVariant.vue`）先只接 `HomeIntro`；US2 的 T048 再接 `LatestPosts`
- 每個故事做完都要跑一次 `pnpm lhci` 看 JS 預算（R8）

### 故事內部順序

- 測試 → 資料／函式 → 元件 → 放進 `index.vue`
- 標 [P] 的任務檔案不同，可平行；E2E 測試雖然都在 `tests/e2e/002-home.spec.ts`，但各自是獨立的 `test()`，可以分開寫完再合併

## Parallel Example

```text
# Foundational：T006、T007 先寫測試；T011～T015 資料檔同時進行；T017、T018 → T019、T020 同時；T021、T023、T024、T025 同時
# US1：T030～T036 同時寫；T037 → T038 → T040；T039、T041 可和 T037 同時
# US2：T042、T043 同時；T044 → T045、T046 同時 → T047 → T048 → T049
# US3：T050～T055 同時；T056 和 T057 同時 → T058 → T059
# US4：T060、T061 同時；T062 → T063；T064 任何時候都可以做
```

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
5. + US4 → 旅行足跡預覽
6. Polish → 無障礙、Lighthouse、quickstart 全過，002 完成

`pnpm spec:status` 會依 `tasks.md` 的勾選數顯示 002 的進度。
