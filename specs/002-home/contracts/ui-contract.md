# 002 首頁：UI Contract

這份合約定義首頁對**使用者、輔助科技、測試與其他功能（003、004、009）**公開的介面。外框（header、`main#main`、footer、`#contact`、語系 head）見 [001 contracts](../../001-site-shell/contracts/ui-contract.md)，這裡不重複。改動任何一項要先改這裡與 spec。

## 1. 頁面結構

`/` 與 `/en` 的 `<main id="main">` 內，由上而下：

| 順序 | 元素 | 條件 |
|---|---|---|
| 1 | `<section aria-labelledby="intro-title">`：大頭照、泡泡、`<h1 id="intro-title">`、補充說明、兩個連結 | 永遠輸出 |
| 2 | `<section aria-labelledby="posts-title">`：`<h2 id="posts-title">`、「看全部文章 →」、文章清單 | 目前語系有文章時才輸出 |
| 3 | `<section aria-labelledby="services-title">`：`<h2>`、「聊聊合作 →」、1～9 張卡片 | 永遠輸出 |

整頁只有一個 `<h1>`；區塊標題都是 `<h2>`，卡片／文章標題是 `<h3>`。

## 2. 自我介紹與狀態泡泡

| 項目 | 合約 |
|---|---|
| 大頭照 | `<img src="{avatar}.webp">`，有 `width`、`height`、`alt`=姓名、`fetchpriority="high"`，**沒有** `loading="lazy"` |
| 漸層框 | 包住大頭照的元素 `data-testid="avatar-ring"`；泡泡 0 筆時仍存在 |
| 泡泡 | `<div data-testid="status-bubble" role="group" tabindex="0" aria-label="最近在做的事">`；內含 `<p aria-live="polite" aria-atomic="true">`，文字為 `pickNowItems` 結果的目前一筆；emoji 前綴 `aria-hidden="true"`。0 筆時整個元素不輸出 |
| 泡泡狀態屬性 | `data-count`＝可顯示筆數、`data-index`＝目前第幾筆（從 0 起）、`data-rotating="true\|false"`（是否啟用自動輪播：已 hydrate、筆數 ≥ 2、沒有減少動態偏好）、`data-paused`（hover／focus 暫停中）、`data-hydrated`（元件已在瀏覽器掛載）。測試用這些屬性判斷狀態，不依賴動畫 |
| 輪播 | 每 4000 ms `data-index` +1（循環）；`mouseenter`／`focusin` 停止計時，`mouseleave`／`focusout` 重新開始 4000 ms；`prefers-reduced-motion: reduce` 或筆數 ≤ 1 時 `data-rotating="false"` |
| 靜態 HTML | 建置輸出就有第一筆的文字（不靠 JS 也看得到） |
| 補充說明 | `<p data-testid="intro-bio">`，內容為 Profile.bio |
| 「關於我 →」 | `<a>` 連到 `/about`（英文 `/en/about`） |
| 「聯絡 →」 | `<a href="#contact">`；`prefers-reduced-motion: no-preference` 時平滑捲動 |

## 3. 最新文章

| 項目 | 合約 |
|---|---|
| 「看全部文章 →」 | 在區塊標題列右側，連到 `/blog`（英文 `/en/blog`） |
| 清單 | `<ol>`，每筆 `<li data-testid="post-item">`，依日期由新到舊，最多 3 筆 |
| 每筆內容 | `<h3>` 內的標題連結、`<time datetime="YYYY-MM-DD">`、標籤（目前語系名稱） |
| 站內文章 | 連到 `/blog/<slug>`（英文 `/en/blog/<slug>`） |
| 外部文章 | `target="_blank" rel="noopener"`，有可見的「外部」標示與螢幕閱讀器文字「（在新分頁開啟）」（004 FR-4） |

## 4. 提供的服務

| 項目 | 合約 |
|---|---|
| 「聊聊合作 →」 | 在區塊標題列右側，`<a href="#contact">` |
| 清單 | `<ul>`，1～9 個 `<li>`，順序 = `data/services.yml` 順序 |
| 卡片 | `<li>` 裡有 `aria-hidden` 圖示、`<h3>` 名稱、說明，以及一個絕對定位蓋滿整張卡片的 `<button type="button" data-service-id="<id>" aria-haspopup="dialog">`（`aria-labelledby` 指向 `<h3>`、`aria-describedby` 指向說明）。標題不放進按鈕裡（`<button>` 只能放文字層級的內容）。卡片可由 003 以同一個元件重用（`source` prop：`home` \| `about`）。卡片本身沒有 `href` |
| 排版 | < 768 px 1 欄；768–1023 px 2 欄；≥ 1024 px 3 欄 |
| hydration | 頁面用 `<LazyServicesSection hydrate-on-visible>`；卡片在靜態 HTML 就有（research R11） |

### 服務視窗（ServiceDialog，FR-15）

同一個區塊只有一個 ServiceDialog，依點到的卡片換內容。用 Reka UI 的 `DialogRoot`、`DialogPortal`、`DialogOverlay`、`DialogContent`、`DialogTitle`、`DialogDescription`、`DialogClose`；元件用 `LazyServiceDialog`，第一次點卡片才載入。

```html
<div role="dialog" aria-modal="true" aria-labelledby="…" aria-describedby="…" data-testid="service-dialog" data-service-id="speaking-hosting">
  <button aria-label="關閉">×</button>
  <svg aria-hidden="true">…</svg>
  <h2 id="…">講者與主持</h2>
  <p id="…">技術分享、研討會議程主持，中英文皆可</p>
  <h3>服務內容</h3>
  <ul data-testid="service-details"><li>…</li></ul>
  <h3>經驗與實績</h3>                         <!-- proofs 0 筆時這兩個都不輸出 -->
  <ul data-testid="service-proofs"><li><a href="https://…" target="_blank" rel="noopener">…<span class="sr-only">（在新分頁開啟）</span></a></li></ul>   <!-- 用 ExternalLink -->
  <a data-testid="service-cta" href="mailto:…?subject=…">寫信給我</a>
</div>
```

| 項目 | 合約 |
|---|---|
| 標題層級 | 視窗在頁面之外（portal），標題用 `<h2>`，小標用 `<h3>` |
| 版面 | 視窗是 flex 直排：標題列與聯絡按鈕不捲動，中間內容區 `overflow-y: auto`（FR-15a）。< 768 px：貼齊底部、寬度滿版、上方圓角、`max-height: 85dvh`。≥ 768 px：畫面置中、`max-w-lg` |
| 動畫 | 手機由下往上滑入、桌機淡入；開啟 200 ms、關閉 150 ms；`prefers-reduced-motion: reduce` 時沒有動畫 |
| mailto 按鈕 | `href="mailto:hanforwork896@gmail.com?subject=<encodeURIComponent(目前語系 title)>"`，文案 `services.dialog.email` |
| 職涯諮詢按鈕 | `href` 為 `services.yml` 的 `url`，`target="_blank" rel="noopener"`，有「（在新分頁開啟）」螢幕閱讀器文字，文案 `services.dialog.form` |
| 關閉 | Esc、關閉按鈕、點背景；關閉後焦點回到觸發的卡片（Reka 預設行為） |
| class | 聯絡按鈕加 `ph-sensitive`（網址含 Email；008 contracts §5） |

## 5. 分析事件

透過 001 的 `useAnalytics().track()` 送出（008 前不送資料）。`track()` 每次呼叫都會在 `window` 觸發 `CustomEvent('hannahtw:track', { detail: { event, props } })`，供測試驗證；屬性不含個資。

| 觸發 | `event` | `props` |
|---|---|---|
| 點服務卡片（開啟視窗） | `service_open` | `{ source: 'home', topic: <id> }`（003 為 `about`；中英文相同） |
| 點視窗的「寫信給我」 | `email_click` | `{ source: 'service_card', topic: <id> }`（中英文相同） |
| 點視窗的「填表預約」 | `career_form_click` | `{ source: 'home' }`（003 為 `about`） |

## 6. 供其他功能使用的函式與元件

| 名稱 | 簽名 | 使用者 |
|---|---|---|
| `pickNowItems(items)` | `(items: NowItem[]) => NowItem[]`（0～3 筆，已排序） | 002 |
| `countVisited(places)` | `(places: TravelPlace[]) => number` | 009 |
| `ServiceCard` | props：`service: Service`；emits `open` | 002、003 |
| `ServiceDialog` | props：`service: Service \| null`、`source: 'home' \| 'about'`、`open`（`v-model:open`） | 002、003 |
| `PostListItem` | props：`post: BlogPostSummary` | 002、004 |
| `StatusBubble` | props：`items: NowItem[]`（已經過 `pickNowItems`） | 002 |
| `useNow()`、`useServices()`、`useTravel()` | 讀 `#now`、`#services`、`#travel`，並提供目前語系的 `pick()`（同 001 的 `useProfile`）；`useNow` 只有 002、`useServices` 給 002 與 003、`useTravel` 只有 009 使用 | 002、003、009 |

## 7. 測試專用頁面（只在 `E2E_FIXTURES=1` 的建置）

| 路徑 | 內容 |
|---|---|
| `/__e2e/home/posts-empty` | 首頁最新文章區，0 篇 |

使用和首頁相同的元件。正式建置（沒有 `E2E_FIXTURES`）**不得**產生 `/__e2e/` 底下任何檔案。
