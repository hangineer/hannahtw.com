# 001 全站框架：Quickstart（驗證指南）

用來確認 001 做完、而且行為符合 spec。實作細節見 `tasks.md`；介面見 [contracts/ui-contract.md](contracts/ui-contract.md)；資料格式見 [data-model.md](data-model.md)。

## 前置條件

- Node 24、pnpm 12（`package.json` 的 `packageManager` 會自動下載）
- 已 clone 完整 Git 歷史（不是 `--depth 1`），否則最後更新日期會不準
- `data/profile.yml` 已填入 Email 與 LinkedIn、GitHub 網址

## 1. 安裝與啟動

```bash
pnpm install
pnpm dev                 # 開發伺服器 http://localhost:3000
```

手動檢查：
- 導覽列依序為「關於我、文章、作品、經歷、旅行足跡」，沒有「聯絡」。
- 右上角可切換中／EN 與深淺色。
- 頁尾有 Email、LinkedIn、GitHub、隱私權聲明、Cookie 設定。

## 2. 建置並用接近正式環境的方式執行

```bash
pnpm generate            # nuxt generate → .output/public
pnpm preview:cf          # wrangler dev，套用 wrangler.jsonc 的 404 設定
```

| 檢查 | 預期 |
|---|---|
| `curl -I http://localhost:8787/not-exist` | `HTTP/1.1 404`，內容是自訂 404 頁（001-AC7） |
| `ls .output/public/404.html` | 存在，而且不是空殼（含 404 頁文字） |
| `pnpm generate` 的輸出 | 沒有 i18n 找不到 locale 檔的警告；`index.html` 有中文導覽文字、`en/index.html` 有英文導覽文字（R6 的 `restructureDir` 驗證） |
| `grep -E 'lang=\|hreflang\|canonical' .output/public/en/index.html` | `<html lang="en">`、zh-TW／en／x-default 三個 hreflang、canonical 指向 `https://hannahtw.com/en`（R6a；001 只有暫時頁面，002 起換成正式頁面，規則相同） |
| `grep -E 'hreflang\|canonical' .output/public/404.html` | 沒有輸出（404 不放 hreflang 與 canonical） |
| 開啟任一頁、DevTools 切到慢速網路、選淺色後重新整理 | 沒有先閃出深色（001-AC6） |

## 3. 自動化測試

```bash
pnpm test:unit           # Vitest：useNavState、useMailto、useTheme、最後更新日期格式化
pnpm test:e2e            # Playwright：001-AC1～001-AC8，加上 axe 無障礙掃描
pnpm lhci                # Lighthouse CI：手機模式四項 ≥ 95
```

預期：
- `001-AC1` 到 `001-AC8` 八個測試全部通過，測試名稱以驗收編號開頭。
- axe 掃描 0 個嚴重或重大問題。
- Lighthouse 四項 ≥ 95（憲章 III）。

## 4. 儲存檢查（008 FR-7a 的前置）

在無痕視窗開啟網站、切換主題與語系、瀏覽數頁後：
- DevTools → Application → Cookies：**沒有任何 Cookie**（001 關閉了 i18n 的語言偵測 Cookie）。
- Local Storage：只有 `hannahtw:theme`。

## 5. CI

push 到 main 時 GitHub Actions 依序執行 lint → Vitest → generate → Playwright → Lighthouse CI，全部通過才執行 `wrangler deploy`；故意讓一個測試失敗並 push，確認 Actions 沒有執行部署步驟。確認 workflow 的 checkout 步驟有 `fetch-depth: 0`，且 repo secrets 有 `CLOUDFLARE_API_TOKEN`。

GitHub 的 `protect-main` ruleset：嘗試 `git push origin --delete main` 應該被拒絕。
