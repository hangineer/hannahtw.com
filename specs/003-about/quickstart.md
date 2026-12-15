# 003 關於我：Quickstart（驗證指南）

用來確認 003 做完、而且行為符合 spec。
- 實作細節見 `tasks.md`。
- 介面見 [contracts/ui-contract.md](contracts/ui-contract.md)。
- 資料格式見 [data-model.md](data-model.md)。
- 設計決定見 [research.md](research.md)。

## 前置條件

- 001、002 已完成，包括 site-data 模組、`pickNowItems`、`countVisited`、ServiceCard、TravelPreview 和 E2E fixtures。
- Node 24、pnpm 12。
- **內容**：在 Hannah 提供真實內容之前，先用佔位內容，所有測試都可以先跑：
  - `content/{zh,en}/about.md`：headline（一句話身分）、description、2–3 段故事
  - `data/skills.yml`：4 項
  - `data/resume.yml` 的 `writing`：3 筆
  - `data/talks.yml`：2 筆
- **作品**：正式資料目前沒有作品，所以正式網站的精選作品區塊不會出現。這是預期行為（FR-4）。

```bash
pnpm install
```

## 1. 建置時檢查（格式錯誤要讓建置失敗）

```bash
pnpm generate
```

預期：建置成功，沒有 `content-validate` 或 `site-data` 的錯誤。

接著分別故意改壞以下資料，每改一項就跑一次 `pnpm generate`。確認每次都**建置失敗**，錯誤訊息包含檔案路徑與欄位，測完還原：

| 改法 | 預期錯誤 |
|---|---|
| `content/en/about.md` 內文加一個 `## 標題` | `content/en/about.md：內文不可以有標題` |
| `content/zh/about.md` 內文只留 1 段 | `content/zh/about.md：內文要有 2–3 個段落` |
| `data/skills.yml` 只留 2 項 | `data/skills.yml：必須有 3～6 筆` |
| `data/skills.yml` 某項 `items: []` | `data/skills.yml [0].items：至少 1 個` |
| `data/resume.yml` 某筆 writing 的 `url` 改成 `http://` | `data/resume.yml writing[0].url：必須以 https:// 開頭` |
| `data/talks.yml` 某筆 `date: 2026-02-30` | `data/talks.yml [0].date：2026-02-30 不是有效日期` |
| 在 `content/zh/projects/` 放一個 `tech: [vuejs]` 的作品 | `content/zh/projects/<檔名>.md tech[0]：vuejs 不在 data/tags.yml` |
| 作品拿掉 `links` | `… links：至少要有一個連結` |

最後一定要確認：**沒有任何一種改法是「建置成功但檔案被略過」**。這就是 research R5 要防止的情況。

## 2. 建置輸出檢查

```bash
pnpm generate
ls .output/public/about/index.html .output/public/en/about/index.html
ls .output/public/__e2e 2>/dev/null && echo "❌ 正式建置不該有測試頁" || echo "✅"
grep -c '<h1' .output/public/about/index.html          # 1
```

## 3. 自動測試

```bash
pnpm lint && pnpm typecheck
pnpm test:unit                                  # formatNowMonth、pickFeatured、sortWriting、sortTalks、site-data、content-validate
pnpm test:e2e                                   # 003-AC1、AC2、AC4～AC11、axe；001、002 的測試也要繼續通過
pnpm generate && pnpm lhci                      # /about、/en/about 四項 ≥ 95，JS ≤ 153,600 bytes
```

跑 E2E 前，port 8787 不能有其他程式占用，例如手動開的 `pnpm preview:cf`。

E2E 對照表：

| 驗收 | 測試頁 | 重點 |
|---|---|---|
| 003-AC1 | `/about`，375 × 667 | 照片與 H1（姓名）在第一個畫面；頭部四個連結；GitHub、LinkedIn 新分頁 + `rel="noopener"`；「經歷 →」連到 `/resume` |
| 003-AC2 | `/about`、`/en/about` | 三行依序是在讀、最近去了、在學；月份是 `2026 年 12 月`／`Dec 2026` 等 |
| 003-AC4 | `/about`、`/en/about` | 6 張卡片；mailto 主旨、職涯諮詢新分頁、事件 `source` 都正確 |
| 003-AC5 | `/about` | 4 個精選作品只顯示前 3 個，順序依 `order`、再依期間；「看全部作品」連到 `/projects` |
| 003-AC6 | `/__e2e/about/now-no-learning`、`now-empty` | 只有兩行；沒有區塊 |
| 003-AC7 | `/__e2e/about/projects-two`、`projects-empty` | 兩張；沒有區塊 |
| 003-AC8 | `/about` | 項目數與順序和 fixture `skills.yml` 相同；類別是 `<strong>`（數量錯誤的建置失敗由 Vitest 測） |
| 003-AC9 | `/about`、`/__e2e/about/writing-empty` | 依年份 2026 → 2024；連結新分頁 + `rel="noopener"`；0 筆沒有區塊 |
| 003-AC10 | `/about`、`/en/about`、`/__e2e/about/talks-empty` | 新的日期在前；`2026/06/29`／`Jun 29, 2026`；沒有連結的那筆沒有括號；0 筆沒有區塊 |
| 003-AC11 | `/about` | 點頭部 Email：`href` 是 `mailto:`，送出一次 `email_click`（`source: "about"`） |

## 4. 手動檢查

用 `pnpm generate && pnpm preview:cf` 開啟 `http://localhost:8787/about`：

| 項目 | 怎麼做 | 預期 |
|---|---|---|
| 第一個畫面 | DevTools 切到 375 × 667 | 不用捲動就看得到照片與 H1 |
| 頭部 | 寬度 375、768、1280 | 手機照片在上；768 以上照片在左、文字在右；連結列換行時不擠在一起 |
| 版面 | 寬度 375、768、1280 | 單欄；精選作品 1 → 2 → 3 欄；服務卡片 1 → 2 → 3 欄；條列區塊行寬不超過故事 |
| Email | 點頭部「Email」 | 開啟郵件程式 |
| 深淺色 | 切換主題 | 文字、分隔線、卡片都跟著變 |
| 英文版 | 開 `/en/about` | 全部是英文；月份是 `Dec 2026`、演講日期是 `Jun 29, 2026`；專長用 `, ` 連接 |
| 鍵盤 | 只用 Tab 走完整頁 | 焦點順序和畫面順序一致，每個焦點都看得到 |
| 導覽 | 看導覽列 | 「關於我」有 `aria-current="page"` |
| 首頁 | 開 `/` | 不受影響：泡泡、「聊聊合作 →」、旅行預覽的 H2 都還在 |

## 5. 換成真實內容後

Hannah 提供真實內容後：
1. 替換 `about.md`、`skills.yml`、`resume.yml` 的 `writing`、`talks.yml` 和照片。
2. 重跑 `pnpm generate`，確認建置時檢查通過。
3. 重跑 `pnpm lhci`，確認 LCP 和分數。
4. 照第 4 節再看一次第一個畫面的高度。

## 檢查紀錄

**2026-12-15（第一版實作完成時；第二版完成後在下方加一筆新紀錄）**

- **環境**：用 E2E 建置（測試資料）在本機 `wrangler dev` 檢查。
- **建置時檢查（§1）**：8 種改壞的情境都讓建置失敗，訊息都有檔案路徑與欄位；沒有「略過檔案但建置成功」的情況。
- **自動測試（§3）**：
  - lint、typecheck 通過。
  - 單元測試 108 個全部通過。
  - E2E 109 個通過、9 個依裝置略過。
- **Lighthouse**：

| 頁面 | 效能 | 無障礙 | 最佳做法 | SEO | JS（bytes） |
|---|---|---|---|---|---|
| `/about` | 100 | 100 | 96 | 100 | 142,807 |
| `/en/about` | 100 | 100 | 96 | 100 | 142,262 |

- **第一個畫面**：375 × 667 下照片與 H1 都在畫面內；「經歷」「聯絡」在故事之後，需要捲動才看得到（003-AC1 不要求連結在第一個畫面）。
- **版面**（寬度 375／768／1280）：

| 區塊 | 375 | 768 | 1280 |
|---|---|---|---|
| 興趣卡片 | 1 欄 | 2 欄 | 2 欄 |
| 精選作品 | 1 欄 | 2 欄 | 3 欄 |
| 服務卡片 | 1 欄 | 2 欄 | 3 欄 |
| 工作方式 | 1 欄 | 1 欄 | 3 欄 |

- **深淺色**：兩種主題都正常。
- **鍵盤**：Tab 順序依序是導覽 → 經歷／聯絡 → 文章 → 作品 → 服務卡片 → 頁尾，和畫面順序一致。
- **導覽**：「關於我」有 `aria-current="page"`。
- **首頁**：泡泡、「聊聊合作 →」、旅行預覽的 H2 都和之前一樣，002 的 E2E 全部通過。

**2026-12-15（第二版實作完成時）**

- **環境**：用正式建置（佔位內容）在本機 `wrangler dev` 檢查。
- **建置時檢查（§1）**：6 種改壞的情境都讓建置失敗，訊息都有檔案路徑與欄位。
- **自動測試（§3）**：
  - lint、typecheck 通過。
  - 單元測試 116 個全部通過。
  - E2E 115 個通過、9 個依裝置略過（含 001、002、a11y）。
- **Lighthouse**：`/about`、`/en/about` 效能 100、無障礙 100、最佳做法 96、SEO 100；JS 143,415 bytes；LCP 0.9 s、CLS 0。
- **頭部**：375 照片在上；768、1280 照片在左、文字在右。連結列 GitHub、LinkedIn、Email、經歷 → 不擠在一起。
- **版面**：單欄；條列區塊行寬不超過故事；服務卡片 1 → 2 → 3 欄。正式資料目前沒有作品與文章，所以沒有精選作品與最新文章區塊（預期行為）。
- **深淺色、英文版**：正常；英文版日期 `Jun 29, 2026`、專長用 `, ` 連接。
- **鍵盤**：Tab 順序依序是導覽 → GitHub、LinkedIn、Email、經歷 → 寫作連結 → 簡報連結 → 服務卡片 → 頁尾，和畫面順序一致。
- **首頁**：002 的 E2E 全部通過，旅行預覽恢復成首頁的單一用法。
