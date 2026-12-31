# 002 首頁：Quickstart（驗證指南）

用來確認 002 做完、而且行為符合 spec。實作細節見 `tasks.md`；介面見 [contracts/ui-contract.md](contracts/ui-contract.md)；資料格式見 [data-model.md](data-model.md)；設計決定見 [research.md](research.md)。

## 前置條件

- 001 已完成（外框、`#contact`、`useMailto`、`useAnalytics`、Lighthouse CI）。
- Node 24、pnpm 12；已 clone 完整 Git 歷史。
- 大頭照：Hannah 之後提供。在那之前用佔位圖 `public/images/avatar.avif`、`avatar.webp`（純色圓形加姓名縮寫，尺寸與正式照片相同），所有測試與 Lighthouse 都可以先跑；換成正式照片後重跑 `pnpm lhci` 確認 LCP。
- 內容已備好：`data/profile.yml` 的 `intro`、`bio`；`data/now.yml`、`data/services.yml`、`data/travel.yml`、`data/tags.yml`；`public/icons/services.svg`。

```bash
pnpm install
```

## 1. 資料驗證（建置失敗要指出欄位）

```bash
pnpm generate
```

預期：建置成功，沒有 `site-data` 的錯誤。再分別故意改壞以下資料，各跑一次 `pnpm generate`，確認**建置失敗**且錯誤訊息包含檔名、索引與欄位，測完還原：

| 改法 | 預期錯誤 |
|---|---|
| `now.yml` 某筆 `type: watching` | `data/now.yml … type` |
| `services.yml` 刪光卡片或超過 9 張 | `data/services.yml：必須有 1～9 筆` |
| `services.yml` 職涯諮詢拿掉 `url` | `… url：action 為 url 時必填` |
| `services.yml` 某張卡片 `details` 只留 1 點 | `data/services.yml [0].details：需要 2～5 點（目前 1 點）` |
| `services.yml` 某個 proof 的 `url` 改成 `http://` | `… proofs[0].url：必須以 https:// 開頭` |
| `travel.yml` 加 `code: XX` | `data/travel.yml … code：不是 ISO 3166-1 alpha-2` |
| `profile.yml` 拿掉 `bio.en` | `data/profile.yml bio：需要 zh 與 en` |

## 2. 建置輸出檢查

```bash
pnpm generate
ls .output/public/images/travel-map-*.svg      # 深色、淺色兩張
ls .output/public/__e2e 2>/dev/null && echo "❌ 正式建置不該有測試頁" || echo "✅"
grep -c 'data-testid="status-bubble"' .output/public/index.html    # 1（靜態 HTML 就有第一筆）
```

## 3. 自動測試

```bash
pnpm test:unit    # pickNowItems、countVisited、site-data 驗證、服務卡片 mailto
pnpm test:e2e     # E2E_FIXTURES=1 建置後跑 002-AC1～AC18，並跑 001 的測試確認沒有退步
pnpm generate && pnpm lhci   # 正式資料；/ 與 /en 四項 ≥ 95、JS ≤ 153,600 bytes
```

預期：
- `002-AC1` 到 `002-AC18` 全部通過，測試名稱以驗收編號開頭；001 的測試仍全部通過。
- axe 掃描首頁（深淺色各一次，以及服務視窗開著時）0 個嚴重或重大問題。
- Lighthouse：`/`、`/en` 效能、無障礙、最佳做法、SEO ≥ 95，`resource-summary:script:size` ≤ 153,600（research R7）。

## 4. 手動檢查（`pnpm preview:cf`，開 http://localhost:8787）

| 情境 | 操作 | 預期 |
|---|---|---|
| 第一個畫面 | DevTools 375 × 667 開 `/` | 大頭照、泡泡、H1、補充說明、「關於我」「聯絡」都在畫面內（002-AC1） |
| 泡泡輪播 | 等 4 秒、8 秒 | 依「在讀 → 最近去了 → 在學」換字；其他元素不跳動 |
| 暫停 | 滑鼠移到泡泡上；或按 Tab 讓泡泡取得焦點 | 停止換字；移開或離開焦點後繼續 |
| 減少動態 | DevTools → Rendering → `prefers-reduced-motion: reduce`，重新整理 | 停在第一筆；點「聯絡」直接跳到頁尾（無平滑捲動） |
| 螢幕閱讀器 | VoiceOver 開啟，讓泡泡輪播 | 換字時朗讀新文字，不打斷正在朗讀的內容；不讀出 emoji |
| 服務視窗 | 寬度 375、1280 點「講者與主持」 | 375 從底部滑上來、1280 置中；內容依序是說明、服務內容、經驗與實績、「寫信給我」 |
| 視窗關閉 | 按 Esc、點背景、點 × | 都會關閉，焦點回到卡片；開著時 Tab 不會跑出視窗 |
| 寫信 | 視窗內點「寫信給我」 | 郵件程式開新信，主旨「講者與主持」；`/en` 為英文名稱 |
| 職涯諮詢 | 開視窗後點「填表預約」 | 新分頁開 Google 表單 |
| 減少動態 | `prefers-reduced-motion: reduce` 開視窗 | 沒有滑入、淡入動畫 |
| 排版 | 寬度 375／800／1280 | 服務卡片 1／2／3 欄 |
| 深淺色 | 切換主題 | 地圖換成對應配色的那張；漸層框、卡片文字對比正常 |
| 內容更新（002-AC5） | 改 `data/now.yml` 一筆 `text`，重新 `pnpm generate` | 泡泡顯示新文字，沒有改任何元件 |

## 5. 分析事件

在 DevTools Console 執行：

```js
addEventListener("hannahtw:track", (e) => console.log(e.detail))
```

點「專題陪跑」卡片 → `{ event: "service_open", props: { source: "home", topic: "project-mentoring" } }`；再點「寫信給我」→ `{ event: "email_click", props: { source: "service_card", topic: "project-mentoring" } }`；`/en` 點同一張 → `topic` 相同。職涯諮詢視窗點「填表預約」→ `{ event: "career_form_click", props: { source: "home" } }`。Network 面板沒有任何分析請求（008 之前）。
