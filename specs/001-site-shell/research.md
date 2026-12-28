# 001 全站框架：Research

Phase 0 的研究結果。每一項都寫「決定、理由、考慮過的其他做法」。版本號為 2026-12-11 查詢 npm 的最新穩定版。

## R1. 專案骨架與版本

- **決定**：Nuxt 4.7（`nuxt generate` 產出 SSG），TypeScript strict，pnpm 12，Node 24。目錄採 Nuxt 4 預設的 `app/` 結構（`app/components`、`app/pages`、`app/composables`、`app/layouts`），`content/`、`data/`、`locales/`、`public/` 放在 repo 根目錄。
- **理由**：Nuxt 4 是目前穩定版；`app/` 結構把程式碼和內容、設定分開，符合憲章 VI（內容與程式分離）。repo 已經用 pnpm 12（`package.json` 的 `packageManager`），本機 Node 24。
- **考慮過**：Nuxt 4 搭配舊的根目錄結構（`components/`、`pages/` 放根目錄）：tech-spec 第 2 節寫的是這種結構，但 Nuxt 4 預設是 `app/`。選 `app/`，並在 plan 完成後把 tech-spec 的目錄樹更新成 `app/…`。

## R2. 樣式：Tailwind v4 + tokens

- **決定**：Tailwind CSS 4.3，以 `@tailwindcss/vite` 掛進 Nuxt 的 `vite.plugins`；`assets/css/tokens.css` 已經是 Tailwind 入口（`@import "tailwindcss"` + `@theme`），在 `nuxt.config.ts` 的 `css` 陣列引入。深淺色靠 `<html data-theme>` 切換變數，不使用 `dark:` 前綴。
- **理由**：tokens 檔已經照 Tailwind v4 的 `@theme` 寫好；憲章 IV 規定只能用 tokens 變數。
- **考慮過**：`@nuxtjs/tailwindcss` 模組：它的主要用途是 Tailwind v3 設定；v4 官方建議用 Vite 外掛。

## R3. 深淺色主題（FR-11～13、001-AC6）

- **決定**：
  - `localStorage` 鍵名 `hannahtw:theme`，值為 `dark` 或 `light`；沒有值時用 `dark`。
  - 在 `app.head.script` 放一段 inline script（`tagPosition: 'head'`），在 CSS 套用前讀取 `localStorage` 並設定 `document.documentElement.dataset.theme`。靜態 HTML **不**輸出 `data-theme`（沒有屬性時 `tokens.css` 的 `@theme` 預設值就是深色），由 inline script 一律設定 `dark` 或 `light`。（實作時調整：若用 `app.head.htmlAttrs` 宣告 `data-theme`，hydration 時 Nuxt 的 head 管理會把它重設成 `dark`，蓋掉使用者選的淺色。）
  - `useTheme()` composable 負責讀寫與切換；切換按鈕用原生 `<button aria-pressed>`（2026-12-24 起，原為 Reka UI `Toggle`，改的原因見 spec FR-13），`aria-label` 依目前狀態顯示「切換到淺色」／「切換到深色」（文案在 `locales/*.json`）。
- **理由**：靜態網站沒有伺服器可以依 Cookie 輸出主題，只能在 head 用同步 script 搶在第一次繪製前設定，才不會閃爍。依 008 FR-7a，主題是同意前允許存放的兩項必要設定之一。
- **考慮過**：`@nuxtjs/color-mode` 模組：功能重疊，而且預設會依系統偏好；spec 規定預設深色，自己寫十幾行就夠，不多加依賴。

## R4. 導覽列目前位置（FR-4、001-AC1）

- **決定**：`useNavState()` 依目前路由（去掉 `/en` 前綴）判斷每個導覽連結的狀態：
  - 路徑完全等於連結 → `aria-current="page"`
  - 路徑以「連結 + `/`」開頭 → `aria-current="true"`
  - 其他 → 不加
  - 首頁不標示任何連結。兩種狀態共用同一個視覺樣式（`data-active` 屬性）。
- **理由**：這是一個純函式，可以用 Vitest 測完所有路徑組合；E2E 只驗證 001-AC1 的兩個代表情境。

## R5. 手機選單（FR-5、001-AC2）

- **決定**：< 768 px 顯示選單按鈕，開啟 Reka UI `Dialog`（`DialogRoot`、`DialogTrigger`、`DialogPortal`、`DialogOverlay`、`DialogContent`）。Esc、點遮罩關閉與焦點回到觸發按鈕都由 Reka UI 處理；點選單中的連結後關閉 Dialog。
- **理由**：憲章 II 規定互動元件以 Reka UI 為基礎，不自己寫焦點管理。
- **考慮過**：純 CSS 漢堡選單：無法正確處理焦點與 Esc。

## R6. 語系切換（FR-3）

- **決定**：001 先安裝 `@nuxtjs/i18n` 10.8，設定 `strategy: 'prefix_except_default'`、`defaultLocale: 'zh-TW'`（網址無前綴）、`en`（`/en` 前綴），以及 `restructureDir: '.'`、`langDir: 'locales'`，讓翻譯檔放在根目錄的 `locales/zh-TW.json`、`locales/en.json`（憲章 VI 指定的位置）。語系切換用 `useSwitchLocalePath()` 產生連結，UI 用 Reka UI `DropdownMenu`（tech-spec 第 6 節）。
- **001 先關閉瀏覽器語言偵測**（`detectBrowserLanguage: false`）。007 FR-6、FR-7 的「只在 `/` 偵測、同意 Cookie 後才記住」在 007 實作：官方的 `detectBrowserLanguage.useCookie` 只能固定開或關，無法依同意狀態切換，所以 007 要自己寫（已查官方文件：`redirectOn: 'root'` 只偵測根路徑，`useCookie: true` 會無條件寫入 `i18n_redirected` Cookie）。
- **理由**：路由結構越早定越好（SDD-README 開發順序）；偵測與 Cookie 屬於 007 的範圍。
- **待實作時確認**：`restructureDir: '.'` 是否能把根目錄當成 i18n 目錄。
  - **驗證方式**（列為 001 的獨立任務，在做任何元件前完成）：`pnpm generate` 沒有 i18n 找不到檔案的警告；`.output/public/index.html` 含 `locales/zh-TW.json` 的導覽文字，`.output/public/en/index.html` 含 `locales/en.json` 的導覽文字。
  - **如果不行**：保留預設的 `restructureDir: 'i18n'`，改設 `langDir: '../locales'`（相對路徑，從 `i18n/` 往上一層解析到根目錄的 `locales/`）。**不要用絕對路徑**：官方文件註明 `langDir` 用絕對路徑在正式建置會失敗。
  - **實作結果（2026-12-11，T048）**：`restructureDir: '.'` + `langDir: 'locales'` 可行，`nuxt generate` 沒有 i18n 警告，`_i18n/*/zh-TW`、`_i18n/*/en` 兩份訊息檔都有產出，不需要改用備案。
  - 不論用哪一種，結果都寫回本節，並同步更新 plan 的 Source Code 與 tech-spec。

## R6a. 語系 head：`<html lang>`、hreflang、canonical（007 FR-3）

- **決定**：在 001 就把語系 head 接好，007 只補驗收測試（007-AC1、007-AC2）。
  - `locales` 寫成物件陣列並加 `language`（官方文件：SEO 功能必填）：`{ code: 'zh-TW', language: 'zh-TW', file: 'zh-TW.json' }`、`{ code: 'en', language: 'en', file: 'en.json' }`。
  - 設定 `baseUrl: 'https://hannahtw.com'`，讓 hreflang 與 canonical 輸出完整網址（官方文件：SEO 功能需要；未設定時只會是相對路徑）。不用函式形式（v11 會移除）；需要在預覽環境覆寫時，用 runtime config `NUXT_PUBLIC_I18N_BASE_URL`。
  - `app/layouts/default.vue` 呼叫 `useHead(useLocaleHead())`，輸出 `<html lang>`、兩個語系的 `hreflang`、`x-default`（指向中文）與 canonical。放在 layout 而不是個別頁面，002～009 的頁面不用各自處理。
  - `app/error.vue`（404）不經過 layout，只用 `useLocaleHead({ seo: false })` 輸出 `<html lang>`；404 頁不輸出 hreflang 與 canonical（不存在的網址不該被索引，也沒有另一語系的對應頁）。
- **理由**：這些都是每頁共用的 head，屬於外框；`useLocaleHead` 由 `@nuxtjs/i18n` 依目前路由自動產生，001 不寫就得在 007 回頭改 layout。Lighthouse SEO ≥ 95（憲章 III）也會檢查 `lang` 與 hreflang。
- **考慮過**：在 `app.vue` 呼叫：`error.vue` 會取代整個 `app.vue`，404 頁拿不到；且 404 需要關掉 SEO 標籤，放 layout 比較好區分。在 `nuxt.config` 開全域 SEO：不能對 404 個別關閉。

## R7. 404 頁（FR-14、001-AC7）

- **決定**：
  - Nuxt：開啟 `experimental.prerenderErrorPages: true`，讓 `app/error.vue` 在建置時渲染成 `404.html`（預設的 `404.html` 只是空殼）。
  - Cloudflare：`wrangler.jsonc` 設定 `assets.not_found_handling: "404-page"`，找不到檔案時回傳最近的 `404.html` 並帶 **404 狀態碼**。
  - 404 頁同時顯示中英文的短訊息與連結（只有回首頁的連結；頁首導覽列本身就能到其他主要頁面），不依網址判斷語言。
  - 頁尾在 404 頁不顯示「最後更新日期」（FR-8a）。
- **理由**：已查官方文件確認以上兩個設定的行為。404.html 在建置時產生，是所有不存在網址共用的同一個檔案，無法依請求的網址決定語言，中英並列最簡單，也不會在載入後換字。
- **考慮過**：`/en/404.html` 另產一份英文版（Cloudflare 會用「最近的」404.html）：需要客製 prerender 路由，MVP 不值得。

## R8. 頁尾「最後更新日期」（FR-8a、001-AC8）

- **決定**：
  - 寫一個本地 Nuxt 模組 `modules/last-updated.ts`：建置時對 `content/`、`data/` 底下每個檔案執行一次 `git log -1 --format=%cI -- <檔案>`，產生「檔案 → ISO 日期」對照表，透過虛擬模組（`#last-updated`）提供給 app。
  - 每個頁面用 `definePageMeta({ contentSources: ['data/resume.yml'] })` 宣告自己的內容來源（中英文版用 `{locale}` 佔位，例如 `content/{locale}/about.md`），頁尾取其中最新的日期，依語系格式化（`2026/12/11`、`Dec 11, 2026`）。
  - 沒有宣告來源的頁面（例如 404）不顯示。
  - 檔案還沒被 commit（本機新檔）時，用該檔案的修改時間，避免開發時出錯。
  - CI：`actions/checkout` 設定 `fetch-depth: 0`，否則淺層 clone 只有一個 commit，日期全部都會是部署當天。
- **理由**：日期只在建置時需要，`git log` 最直接；頁面宣告來源，比用路由自動猜測可靠，也方便 001-AC8 的測試（測試用固定日期的暫存 repo 或 mock 對照表）。
- **考慮過**：Nuxt Content 的檔案修改時間：clone 下來的檔案時間都是 clone 當下，不準。

## R9. 頁尾連結與事件（FR-6～10）

- **決定**：
  - 社群連結與 Email 讀 `data/profile.yml`（見 data-model）。Email 連結用 `useMailto()`（不帶主旨）。
  - 外部連結元件 `ExternalLink` 統一加 `target="_blank" rel="noopener"`（憲章 4、001-AC5）。
  - `email_click` 透過 `useAnalytics().track()` 送出。001 只實作 composable 的介面，PostHog 初始化與同意狀態控制在 008 完成；在 008 完成前，`track()` 不送任何資料。
  - 「Cookie 設定」按鈕在 001 只放按鈕並呼叫 `useConsent().reopen()`；橫幅本身屬於 008。
- **理由**：001 只負責外框，避免在 001 就引入 PostHog 和同意邏輯，導致 001 的範圍變大。

## R10. 測試與 CI 骨架

- **決定**：Playwright 1.66 + `@axe-core/playwright` 4.14（E2E 與無障礙）、Vitest 5.1 + `@nuxt/test-utils` 4.5（單元）。E2E 跑在 `nuxt generate` 的輸出上，用 `wrangler dev` 啟動，盡量接近正式環境（包含 404 狀態碼）。GitHub Actions：lint → Vitest → generate → Playwright → Lighthouse CI。
- **理由**：憲章 V；001-AC7 的 404 狀態碼只有在 Cloudflare 的 asset 行為下才測得準。
- **考慮過**：`nuxt preview` / `npx serve`：不會套用 `not_found_handling`，404 狀態碼可能不同。

## R11. 字型

- **決定**：用 `@nuxt/fonts` 1.2 自動處理 Google Fonts（Inter、Noto Sans TC、JetBrains Mono），只載入 tokens 檔註解裡列的字重。
- **理由**：tech-spec 架構圖已包含 Google Fonts；模組會自動加 `preconnect`／`font-display`，有助於 LCP 和 CLS。
- **待實作時確認**：中文字型對 LCP 的影響，用 Lighthouse CI 驗證是否達到 95 分。
- **實作結果（2026-12-11，T049）**：7 個頁面手機模式 LCP 0.8–0.9 s，效能／無障礙／SEO 皆 1.0、最佳做法 0.96，字型不需調整。
- **⚠️ JS 預算餘裕很小**：首頁 JS 傳輸 150,417 bytes，上限 153,600（約 98%）。幾乎全部在同一個入口 chunk：Vue、vue-router、vue-i18n、Reka UI 的 Dialog／DropdownMenu／Toggle（含定位用的 floating-ui）。002 加上首頁內容後很可能超標，可考慮：
  - `MobileMenu`、`LocaleSwitcher` 改成 lazy 元件並延遲 hydration（使用者互動時才載入）
  - 檢查 vue-i18n 是否只打包 runtime（翻譯已在建置時預先編譯）
  - 必要時改用不需要 floating-ui 的語系切換（例如兩個連結）
