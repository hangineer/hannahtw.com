# 002 首頁：UI Contract

這份合約定義首頁對**使用者、輔助科技、測試與其他功能（003、004、009）**公開的介面。外框（header、`main#main`、footer、`#contact`、語系 head）見 [001 contracts](../../001-site-shell/contracts/ui-contract.md)，這裡不重複。改動任何一項要先改這裡與 spec。

## 1. 頁面結構

`/` 與 `/en` 的 `<main id="main">` 內，由上而下：

| 順序 | 元素 | 條件 |
|---|---|---|
| 1 | `<section aria-labelledby="intro-title">`：大頭照、泡泡、`<h1 id="intro-title">`、補充說明、兩個連結 | 永遠輸出 |
| 2 | `<section aria-labelledby="posts-title">`：`<h2 id="posts-title">`、「看全部文章 →」、文章清單 | 目前語系有文章時才輸出 |
| 3 | `<section aria-labelledby="services-title">`：`<h2>`、「聊聊合作 →」、6 張卡片 | 永遠輸出 |
| 4 | `<section aria-labelledby="travel-title">`：`<h2>`、「去過 N 個國家／地區」、地圖縮圖 | N ≥ 1 時才輸出 |

整頁只有一個 `<h1>`；區塊標題都是 `<h2>`，卡片／文章標題是 `<h3>`。

## 2. 自我介紹與狀態泡泡

| 項目 | 合約 |
|---|---|
| 大頭照 | `<picture>`（AVIF、WebP）內的 `<img>`，有 `width`、`height`、`alt`=姓名、`fetchpriority="high"`，**沒有** `loading="lazy"` |
| 漸層框 | 包住大頭照的元素 `data-testid="avatar-ring"`；泡泡 0 筆時仍存在 |
| 泡泡 | `<div data-testid="status-bubble" role="group" tabindex="0" aria-label="最近在做的事">`；內含 `<p aria-live="polite" aria-atomic="true">`，文字為 `pickNowItems` 結果的目前一筆；emoji 前綴 `aria-hidden="true"`。0 筆時整個元素不輸出 |
| 泡泡狀態屬性 | `data-count`＝可顯示筆數、`data-index`＝目前第幾筆（從 0 起）、`data-rotating="true\|false"`（是否啟用自動輪播：已 hydrate、筆數 ≥ 2、沒有減少動態偏好）、`data-paused`（hover／focus 暫停中）、`data-hydrated`（元件已在瀏覽器掛載）。測試用這些屬性判斷狀態，不依賴動畫 |
| 輪播 | 每 4000 ms `data-index` +1（循環）；`mouseenter`／`focusin` 停止計時，`mouseleave`／`focusout` 重新開始 4000 ms；`prefers-reduced-motion: reduce` 或筆數 ≤ 1 時 `data-rotating="false"` |
| 靜態 HTML | 建置輸出就有第一筆的文字（不靠 JS 也看得到） |
| 補充說明 | `<p data-testid="intro-bio">`，內容為 Profile.bio |
| 「經歷 →」 | `<a>` 連到 `/resume`（英文 `/en/resume`） |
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
| 清單 | `<ul>`，6 個 `<li>`，順序 = `data/services.yml` 順序 |
| 卡片 | 整張是一個 `<a data-service-id="<id>">`，內含 `aria-hidden` 圖示、`<h3>` 名稱、說明。卡片可由 003 以同一個元件重用（`source` prop：`home` \| `about`） |
| mailto 卡片 | `href="mailto:hanforwork896@gmail.com?subject=<encodeURIComponent(目前語系 title)>"` |
| 職涯諮詢 | `href` 為 `services.yml` 的 `url`，`target="_blank" rel="noopener"`，有「（在新分頁開啟）」螢幕閱讀器文字 |
| 排版 | < 768 px 1 欄；768–1023 px 2 欄；≥ 1024 px 3 欄 |

## 5. 分析事件

透過 001 的 `useAnalytics().track()` 送出（008 前不送資料）。`track()` 每次呼叫都會在 `window` 觸發 `CustomEvent('hannahtw:track', { detail: { event, props } })`，供測試驗證；屬性不含個資。

| 觸發 | `event` | `props` |
|---|---|---|
| 點 mailto 服務卡片 | `email_click` | `{ source: 'service_card', topic: <id> }`（中英文相同） |
| 點職涯諮詢 | `career_form_click` | `{ source: 'home' }`（003 為 `about`） |

## 6. 旅行足跡預覽

| 項目 | 合約 |
|---|---|
| 國家數 | 「去過 N 個國家／地區」。V1.1 前是 `<p>` 純文字，不是連結；V1.1 後改成連到 `/life`（英文 `/en/life`）的連結，文字後加「→」 |
| 地圖 | 兩個 `<img loading="lazy" width height>`：`/images/travel-map-dark.svg`、`/images/travel-map-light.svg`，依 `<html data-theme>` 只顯示一張；兩張 `alt` 相同（`home.travel.mapAlt`），隱藏的那張以 `display: none` 排除於無障礙樹 |
| 產生 | 建置時由 `modules/travel-map.ts` 依 `data/travel.yml` 與 tokens 產生；不可手動修改 |

## 7. 供其他功能使用的函式與元件

| 名稱 | 簽名 | 使用者 |
|---|---|---|
| `pickNowItems(items)` | `(items: NowItem[]) => NowItem[]`（0～3 筆，已排序） | 002、003 |
| `countVisited(places)` | `(places: TravelPlace[]) => number` | 002、003、009 |
| `TRAVEL_LINK` | 常數：`null`（V1.1 前不連出去）；V1.1 改成 `'/life'` | 002、003 |
| `ServiceCard` | props：`service: Service`、`source: 'home' \| 'about'` | 002、003 |
| `PostListItem` | props：`post: BlogPostSummary` | 002、003、004 |
| `StatusBubble` | props：`items: NowItem[]`（已經過 `pickNowItems`） | 002 |
| `useNow()`、`useServices()`、`useTravel()` | 讀 `#now`、`#services`、`#travel`，並提供目前語系的 `pick()`（同 001 的 `useProfile`） | 002、003、009 |

## 8. 測試專用頁面（只在 `E2E_FIXTURES=1` 的建置）

| 路徑 | 內容 |
|---|---|
| `/__e2e/home/now-single` | 首頁自我介紹區，泡泡資料只有 1 筆 |
| `/__e2e/home/now-empty` | 首頁自我介紹區，泡泡資料 0 筆 |
| `/__e2e/home/posts-empty` | 首頁最新文章區，0 篇 |

使用和首頁相同的元件。正式建置（沒有 `E2E_FIXTURES`）**不得**產生 `/__e2e/` 底下任何檔案。
