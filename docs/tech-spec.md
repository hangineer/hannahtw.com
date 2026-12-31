# hannahtw.com Tech Spec

> 技術實作規格。專案原則見 `.specify/memory/constitution.md`；各功能需求見 `specs/`。
> 跑 `/speckit.plan` 時，以這份文件作為技術背景。

## 1. 系統架構

整個網站是靜態網站：內容和程式碼都放在 GitHub，push 後由 CI 建置成靜態 HTML 並部署到 CDN，沒有自己的伺服器或資料庫要維護。

```mermaid
flowchart LR
    repo["GitHub repo"] -- push --> ci["GitHub Actions<br/>lint、Vitest、Playwright、<br/>Lighthouse CI、nuxt generate"]
    ci -- 部署 --> cf["Cloudflare Workers 靜態資源<br/>（hannahtw.com）"]
    cf -- "HTML、CSS、JS" --> browser["訪客瀏覽器"]
    browser -- 同意後用 Cookie --> posthog["PostHog"]
    browser --> fonts["Google Fonts"]
```

- 聯絡方式是頁尾的 Email 連結（mailto），不經過任何後端或表單服務。
- 新增文章或旅行地點只要改 repo 裡的檔案並 push。

## 2. 專案目錄

```
hannahtw/
├─ .specify/memory/constitution.md   專案原則
├─ .specify/feature.json             目前在做的功能（Spec Kit 指令讀這裡，不進版控）
├─ specs/                            各功能規格（spec / plan / tasks）
├─ docs/tech-spec.md                 本文件
├─ content/
│  ├─ zh/ en/
│  │  ├─ blog/                       技術文章
│  │  ├─ projects/                   作品詳細頁
│  │  ├─ about.md                    關於我的故事
│  │  └─ privacy.md                  隱私權聲明
├─ data/
│  ├─ profile.yml                    姓名、介紹、Email、社群連結
│  ├─ now.yml                        最近在做的事
│  ├─ services.yml                   服務卡片（首頁與關於我共用）
│  ├─ tags.yml                       文章標籤與作品技術標籤清單（id 與中英文名稱）
│  ├─ resume.yml                     關於我的工作經歷、寫作、社群志工、證照
│  ├─ skills.yml                     關於我的技術專長
│  ├─ talks.yml                      內外部演講（關於我）
│  └─ travel.yml                     旅行足跡（代碼、城市、連結；/travel 使用）
├─ locales/                          zh-TW.json、en.json
├─ app/                              Nuxt 4 預設的程式碼目錄
│  ├─ components/                    Nav、Footer、ServiceCard、ServiceDialog、StatusBubble、ProjectCard、ProjectIndex、ProjectDetail、BlogIndex、TravelFootprint…
│  ├─ composables/                   useMailto、useTheme、useAnalytics、useBlogIndex、useProjectIndex…
│  ├─ utils/                         純函式（blog.ts、project.ts…，Vitest 測試）
│  ├─ e2e/                           E2E 測試頁（只在 E2E 建置加入，如 ProjectsVariant.vue）
│  ├─ layouts/                       共用外框
│  ├─ pages/                         各頁路由（projects/index.vue、projects/[slug].vue、travel.vue…）
│  └─ error.vue                      404 頁
├─ modules/                          本地 Nuxt 模組：last-updated（最後更新日期）、profile-schema、
│                                    site-data（data/*.yml 驗證）、travel-map（建置時產生足跡地圖）、
│                                    travel-geo（建置時產生國名與洲別 #travel-geo）、
│                                    content-validate（建置時檢查 about.md、文章與作品的 front matter 與內文段落）、
│                                    e2e-fixtures（只在 E2E 建置加測試頁）
├─ schemas/content.ts                Markdown front matter 的 zod schema（content.config.ts 與 content-validate 共用）
├─ shared/                           網頁與建置共用、不依賴 zod 的常數（作品類別、段落）與 tokens 讀取
├─ assets/css/tokens.css             設計 tokens
├─ public/                           圖片（images/）、服務卡片圖示（icons/services.svg）、全站分享圖 og-default.png
├─ tests/e2e/                        Playwright（依 spec 驗收編號命名）
├─ tests/fixtures/                   E2E 專用資料（E2E_FIXTURES=1 時取代 now、skills、resume、talks、travel、文章與作品；
│                                    public/ 的測試圖片只在 E2E 建置加入）
├─ tests/unit/                       Vitest
└─ .github/workflows/                CI 設定
```

## 3. 資料流

| 情境 | 流程 |
|---|---|
| 更新內容 | 改 Markdown 或 YAML → push 到 main → CI 檢查 → 全部通過才自動部署 |
| 訪客瀏覽 | CDN 回傳靜態頁面 → 瀏覽器載入字型與分析腳本 |
| 聯絡 | 點 Email 連結 → 開啟訪客自己的郵件程式（mailto，主旨依卡片帶入） |
| 足跡地圖 | 建置時用 d3-geo 依 travel.yml 畫好深淺兩張 SVG，國名與洲別也在建置時算好；瀏覽器只載入圖片，地圖沒有互動 |

## 4. 技術選型

| 項目 | 選擇 | 理由 |
|---|---|---|
| 框架 | Nuxt（SSG 模式） | 與日常 Vue 技術棧一致，SEO 友善 |
| 內容 | Nuxt Content（Markdown／YAML） | 用 Git 管理文章、作品與關於我的資料，不需後台 |
| 樣式 | Tailwind CSS | 與工作技術棧一致，方便做深淺色主題 |
| 多語系 | @nuxtjs/i18n | 路由前綴與 hreflang 自動處理 |
| 分析 | PostHog（同意後才用 Cookie） | 內建跳出率等網站分析，也能追蹤自訂事件；同意 Cookie 後可記錄地理位置 |
| 地圖 | d3-geo + world-atlas TopoJSON | 建置時產生輕量 SVG，可自訂配色 |
| 部署 | Cloudflare Workers 靜態資源 + hannahtw.com | Cloudflare 建議新的靜態網站用 Workers；靜態資源請求免費 |
| 起始範本 | 從零建置 | 展現架構與元件設計能力 |
| 元件基礎 | Reka UI（headless） | 無障礙行為現成，樣式完全照自己的設計系統 |
| OG 分享圖 | 靜態圖片 | MVP：內容的 cover 或全站預設圖 `public/og-default.png`；V1 自動產生時再評估 nuxt-og-image |
| 測試 | Playwright（E2E）+ Vitest（單元） | E2E 對應 spec 驗收標準；Vitest 是 Nuxt 生態系常用的單元測試工具 |

## 5. 設計 tokens

所有樣式變數集中在 `assets/css/tokens.css`，預設深色，`<html data-theme="light">` 切換淺色。

| 類別 | 設定 |
|---|---|
| 底色 | 深色 #0F1B26 深海藍；淺色 #F5F9FC |
| 輔助色 | 深色 #7CCBE8 水藍；淺色 #1B7399 海藍（水藍在淺底對比不足） |
| 強調色 | 暖橘，標示台灣與重點；深色 #F2A65A，淺色 #A8500F |
| 對比 | 所有文字色在底色與卡片上皆 ≥ 4.5:1（WCAG 2.1 AA） |
| 字型 | Inter + Noto Sans TC；程式碼與標籤用 JetBrains Mono |
| 字級 | 倍率 1.25、基準 16px；標題以 clamp() 在 375–1280px 間縮放 |
| 行高 | 內文 1.75、標題 1.3 |

Figma 檔案「hannahtw.com 個人網站」中的 Variables 與 Text Styles 和 tokens 檔保持一致。

## 6. 元件

互動元件以 Reka UI 的 headless 元件為基礎，無障礙行為（鍵盤操作、焦點管理、ARIA）由 Reka UI 處理，樣式全部用 Tailwind 與 `tokens.css`。安裝後在 `nuxt.config.ts` 的 modules 加入 `reka-ui/nuxt` 即可自動引入。

| 元件 | Reka UI 基礎 | 用在 |
|---|---|---|
| 手機版導覽選單 | Dialog | 全站導覽列 |
| 語系切換 | DropdownMenu | 導覽列 |
| 深淺色切換 | Toggle | 導覽列 |
| 文章分享 | DropdownMenu | 文章頁 |

按鈕、卡片、標籤、狀態泡泡、Cookie 同意橫幅沒有複雜的互動行為，直接自己寫。

### mailto 連結
- `useMailto(topic?: string)` 產生 `mailto:hanforwork896@gmail.com?subject=<encodeURIComponent(topic)>`。
- 服務卡片資料（`data/services.yml`）：`id`（固定英文代號，例如 `project-mentoring`）、`title`、`description`（皆為 `{ zh, en }`）、`icon`、`action: mailto | url`、`url`（action 為 url 時）。mailto 主旨用目前語系的 `title`。

## 7. 分析事件

PostHog 以 `cookieless_mode: "on_reject"` 初始化：訪客同意前不寫入 Cookie 或瀏覽器儲存空間，同意後才用 Cookie 追蹤並記錄地理位置。

- 要先在 PostHog 專案設定開啟無 Cookie 追蹤，否則拒絕者的事件會被忽略。
- 拒絕 Cookie 的訪客仍會以無 Cookie 方式計入，但沒有地理位置。
- 接受時呼叫 `posthog.opt_in_capturing()`，拒絕時呼叫 `posthog.opt_out_capturing()`。

| 事件 | 觸發時機 | 屬性 |
|---|---|---|
| `service_open` | 點服務卡片打開服務視窗 | `source`（home、about）、`topic`（卡片 `id`） |
| `email_click` | 點擊頁尾、服務視窗的「寫信給我」或關於我頭部的 Email 連結 | `source`（footer、service_card、about）、`topic`（卡片 `id`，中英文版相同） |
| `career_form_click` | 點擊職涯諮詢視窗的「填表預約」 | `source`（home、about） |
| 首頁跳出率 | 不必自訂事件 | 由 PostHog 網站分析從自動收集的瀏覽資料計算 |

事件名稱一律用小寫英文加底線，屬性不放姓名、Email 等可識別個人的資料。

## 8. 部署

| 項目 | 做法 |
|---|---|
| 主機 | Cloudflare Workers 靜態資源：`nuxt generate` 產出 `.output/public`，`wrangler.jsonc` 的 `assets.directory` 指向這個資料夾，用 `wrangler deploy` 部署 |
| 網域 | hannahtw.com 的 DNS 交給 Cloudflare 管理，在 Worker 設定自訂網域；www 轉址到主網域 |
| 環境變數 | PostHog 專案金鑰是前端公開值，以 `NUXT_PUBLIC_*` 在建置時注入；Cloudflare API token 放 GitHub Actions secrets |
| CI／CD | push 到 main 時依序執行 lint、Vitest、generate、Playwright、Lighthouse CI；全部通過才執行 `wrangler deploy`，任一失敗即不部署 |
| 分支保護 | GitHub ruleset `protect-main`：只限制刪除 main 與 force push；不要求 PR 或狀態檢查（一人開發直接 push） |
| 還原 | 從 Cloudflare 後台的部署紀錄回滾到上一版，或在本機重新部署上一個 commit |

## 9. OG 分享圖

MVP 參考 Medium 的做法，不在建置時產生圖片（憲章 3.1.1）：

- 全站預設圖 `public/og-default.png`（1200×630）：深海藍底、左上 hannahtw.com（水藍）、中央姓名、左下身分、右下暖橘色小圓點。目前是暫用圖，之後由 Hannah 替換
- 文章：front matter 有 `cover`（png／jpg）時用它（004 FR-9）；作品：有 `<cover>.jpg` 時用它（005 FR-10）；其餘頁面用預設圖
- 設定集中在 `app/utils/blog.ts` 的 `ogImageUrl()`；layout 輸出預設的 `og:image` 與 `twitter:card=summary_large_image`，各頁可覆寫
- V1 自動產生分享圖時再評估 nuxt-og-image：它產生中文圖需要把 Noto Sans TC 設為全站字型（`global: true`），會改變網站字型與載入量，要改用只給它讀的本地字型檔

## 10. 測試

- E2E 用 Playwright：每條 spec 驗收標準一個測試，測試名稱帶驗收編號（例如 `test('001-AC4 footer email is mailto', …)`）。
- 單元測試用 Vitest：優先測 mailto 連結（收件人與主旨）、語系切換、主題切換、地圖資料轉換。
- 兩者都在 push 到 main 時的 CI 執行，失敗就不部署。
- 無障礙：Playwright 搭配 `@axe-core/playwright` 掃描各頁，0 個嚴重或重大問題。

## 11. 待決事項

- [x] PR 預覽在 Cloudflare Workers 的做法：不需要，一人開發不走 PR（憲章 3.0.0）
- [x] 職涯諮詢申請表單的網址：已決定，見 `specs/002-home/spec.md` 待決事項
