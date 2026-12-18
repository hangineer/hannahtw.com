# 005 作品集：介面合約

E2E 依這份合約撰寫；`data-testid` 只在沒有合適的 role 或標籤可以選取時使用。

## 1. 路由

| 網址 | 內容 | 不存在時 |
|---|---|---|
| `/projects`、`/en/projects` | 作品列表 | — |
| `/projects/<slug>`、`/en/projects/<slug>` | 作品詳細頁 | 404 |
| `/__e2e/projects/empty` | 只在 E2E 建置：0 個作品的列表（005-AC14） | — |

## 2. 列表頁（`app/pages/projects/index.vue` + `ProjectIndex`）

```
H1 作品
<section aria-labelledby="project-list-title">
  H2.sr-only 作品列表
  <ul data-testid="project-list"> ProjectCard（show-category）× n </ul>    ← 有作品時
  <p data-testid="project-empty">還沒有作品</p>  ← 0 個時
</section>
```

- 沒有類別篩選（2026-12-17，research R3）；列表一次顯示全部作品，依 FR-1 的順序。
- 頁面用 `<LazyProjectIndex hydrate-never>` 渲染，沒有互動（research R10）。
- 版面：`grid`，手機 1 欄、`md` 2 欄、`lg` 3 欄（FR-4）。

## 3. 作品卡片（`ProjectCard`，003 已存在）

- 新 prop：`linkedTags: ReadonlySet<string>`（預設空集合）；`showCategory: boolean`（預設 `false`，作品列表傳 `true`）。
- 類別：`showCategory` 時在名稱上方輸出 `<p data-testid="project-category">工作 · 社群</p>`（`projects.category.<id>`，以「 · 」分隔，005-AC1）。
- 技術標籤：在 `linkedTags` 裡 → `<a href="/blog?tag=<id>">`（`NuxtLinkLocale`）；否則 `<span>`，只有文字。
- 封面：`<picture>` avif + webp，`alt=coverAlt`，`loading="lazy"`（005-AC4）。
- 只有名稱是連到詳細頁的連結（003 的設計）。

## 4. 詳細頁（`app/pages/projects/[slug].vue` 查資料 + `ProjectDetail` 畫面）

```
<picture> 封面（alt=coverAlt，fetchpriority="high"）
H1 <title>
<dl data-testid="project-meta"> 期間 · 角色 · 技術（技術標籤規則同 §3） </dl>
<div data-testid="project-body"> 內文：H2 背景／我的角色／技術挑戰與解法／成果 </div>
<section aria-labelledby="project-links-title">
  H2 連結
  <ul> <a target="_blank" rel="noopener">label<span class="sr-only">（在新分頁開啟）</span></a> × n </ul>
</section>
<nav aria-label="其他作品" data-testid="project-nav">
  <a rel="prev">上一個：<title></a>   ← 第一個作品沒有
  <a rel="next">下一個：<title></a>   ← 最後一個作品沒有
</nav>
```

- 頁面用 `<LazyProjectDetail hydrate-never>` 渲染整個畫面（含內文 `ContentRenderer`），沒有互動（research R5、R10）。
- 標題層級：H1 → H2（內文 4 個 + 連結），不跳號。

## 5. SEO

| 項目 | 列表 | 詳細頁 |
|---|---|---|
| `<title>` | 作品 · Hannah Wang | <作品名稱> · Hannah Wang |
| description | `projects.description` | `summary` |
| `og:image` | `https://hannahtw.com/og-default.png` | `<cover>.jpg` 的完整網址；沒有時同列表（FR-10、005-AC13） |
| canonical、hreflang | layout 輸出（001） | 同左 |

## 6. 建置失敗訊息（content-validate）

| 情況 | 訊息包含 |
|---|---|
| 類別不合法 | `<檔案> category[i]：只能是 work、oss、community、design`（003 已有） |
| `tech` 不在 tags.yml | `<檔案> tech[i]：<id> 不在 data/tags.yml`（003 已有） |
| 沒有 `links` | `<檔案> links：`（003 已有） |
| 缺少段落 | `<檔案>：缺少「## <標題>」`（005-AC12） |
| 段落順序錯或多出 H2 | `<檔案>：H2 必須依序是「…」，目前是「…」` |

## 7. 測試資料約定（`E2E_FIXTURES=1`）

| 作品 | category | tech | order／period | 用途 |
|---|---|---|---|---|
| fixture-a | work | vue, career | 1／2021-01 | AC5 的 A（沒有「上一個」）；AC9（職涯不是連結）、AC13（有 .jpg） |
| fixture-b | work, community | vue, nuxt | 2／2024-03 | AC5 的 B；AC1（卡片顯示「工作 · 社群」） |
| fixture-c | community | vue, nuxt | 2／2022-01 | AC5 的 C |
| fixture-d | oss | vue, nuxt | 5／2020-01 | |
| fixture-e | work | vue, nuxt | 6／2025-01 | 最後一個（沒有「下一個」） |

順序：A → B → C → D → E（AC5：A 沒有上一個；B 的上一個是 A、下一個是 C）。沒有 `design` 類作品。英文版同樣 5 個作品、同樣的類別與排序。
