# 005 作品集：驗證指南

## 1. 自動測試

```bash
pnpm lint && pnpm typecheck
pnpm test:unit                                  # compareProjects、neighbors、tagsWithPosts、content-validate 的作品段落
pnpm test:e2e tests/e2e/005-projects.spec.ts    # 005-AC1～AC14，AC7、AC8、AC10 已刪除（E2E_FIXTURES=1）
pnpm test:e2e tests/e2e/a11y.spec.ts            # /projects、/projects/fixture-a、/en/projects、/en/projects/fixture-b、/__e2e/projects/empty，深淺兩色
pnpm lhci                                       # /projects、/projects/fixture-a、/en/projects 四項 ≥ 95，JS ≤ 153,600 bytes
```

## 2. 建置失敗的情境（content-validate，005-AC9、AC11、AC12）

在測試資料的一個作品上逐項改壞，`E2E_FIXTURES=1 pnpm generate` 應失敗並顯示 contracts §6 的訊息，測完還原：

| 改法 | 預期訊息 |
|---|---|
| 刪掉 `## 技術挑戰與解法` | `缺少「## 技術挑戰與解法」` |
| 把 `## 成果` 移到 `## 背景` 前面 | `H2 必須依序是…` |
| `tech: [vuejs]` | `tech[0]：vuejs 不在 data/tags.yml` |
| 刪掉 `links` | `links：` |
| `category: [web]` | `category[0]：只能是…` |

## 3. 建置輸出

| 檢查 | 預期 |
|---|---|
| `.output/public/projects/index.html` | 有 5 張卡片（E2E 資料），每張有類別 |
| `.output/public/projects/fixture-a/index.html` | `og:image` 是 `/images/fixtures/project-a.jpg` 的完整網址 |
| 其他作品頁 | `og:image` 是 `/og-default.png` |
| 正式建置（沒有 `E2E_FIXTURES`） | 沒有 `/__e2e/`、沒有 `images/fixtures/` |

## 4. 手動檢查

| 項目 | 做法 | 預期 |
|---|---|---|
| 鍵盤 | 在列表與詳細頁用 Tab 走過名稱、技術標籤、連結、上一個／下一個 | 焦點清楚，順序和畫面一致 |
| 版面 | 375／768／1280，深淺兩色截圖 | 1／2／3 欄；卡片高度一致 |
| 分享圖 | LinkedIn Post Inspector 貼作品網址 | 顯示封面 jpg 或預設圖 |

### 檢查紀錄

（實作後填寫）
