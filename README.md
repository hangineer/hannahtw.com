# hannahtw.com

## 開發指令

需要 Node 24；套件管理用 pnpm（版本由 `package.json` 的 `packageManager` 指定）。

| 指令               | 用途                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `pnpm install`     | 安裝套件                                                                                   |
| `pnpm dev`         | 開發伺服器（http://localhost:3000）                                                        |
| `pnpm generate`    | 產生靜態網站到 `.output/public`                                                            |
| `pnpm preview:cf`  | 用 Wrangler 在本機以 Cloudflare 的方式執行建置結果（http://localhost:8787，含 404 狀態碼） |
| `pnpm lint`        | ESLint                                                                                     |
| `pnpm test:unit`   | Vitest 單元測試                                                                            |
| `pnpm test:e2e`    | Playwright E2E 測試（會自動建置並啟動 `preview:cf`）                                       |
| `pnpm lhci`        | Lighthouse CI（先跑過 `pnpm generate`）                                                    |
| `pnpm spec:status` | 列出各功能的規格與實作進度                                                                 |

push 到 `main` 時，GitHub Actions 會依序跑 lint、單元測試、E2E、Lighthouse，全部通過才部署（見 `.github/workflows/ci.yml`）。
