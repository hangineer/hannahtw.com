# 003 關於我：UI Contract

`/about` 與 `/en/about` 輸出的 HTML 結構、元件介面與共用函式。E2E 測試與 005、006 依這份文件。**第二版（2026-12-15）**：刪除工作方式、工作之外；頭部改版；新增技術專長、寫作、演講與分享。

## 1. 頁面結構

`<main>` 裡的區塊依下表順序輸出，每個區塊都是 `<section aria-labelledby>`。整頁只有一個 `<h1>`。

| # | `aria-labelledby` | 標題 | 內容 | 輸出條件 |
|---|---|---|---|---|
| 1 | `about-intro-title` | `<h1>` = `profile.name` | 照片、一句話身分、連結列、`<hr>`、故事 | 永遠輸出 |
| 2 | `now-title` | `<h2>` 最近在做的事 | 近況清單 | `pickNowItems` ≥ 1 筆 |
| 3 | `skills-title` | `<h2>` 技術專長 | 3～6 項 | 永遠輸出（`skills.yml` 保證 3～6 筆） |
| 4 | `projects-title` | `<h2>` 精選作品 | 最多 3 張 ProjectCard、「看全部作品 →」 | 精選作品 ≥ 1 個 |
| 5 | `writing-title` | `<h2>` 寫作 | 系列文清單 | `writing` ≥ 1 筆 |
| 6 | `talks-title` | `<h2>` 演講與分享 | 活動清單 | `talks.yml` ≥ 1 筆 |
| 7 | `posts-title` | `<h2>` 最新文章 | 同 002 §3 | 目前語系文章 ≥ 1 篇 |
| 8 | `services-title` | `<h2>` 可以找我聊的事 | 副標 + 6 張 ServiceCard | 永遠輸出 |

- 頁面 head：
  - `<title>`：`關於我 · Hannah Wang`。用 `useHead({ title: about.title })`，「· Hannah Wang」由 layout 的 titleTemplate 加上。
  - `description`：about.md 的 `description`。
  - `contentSources`：見 research R10。
- 版面：單欄，最大寬度和首頁相同（`max-w-5xl`）。

## 2. 頭部與故事（AboutIntro）

```html
<section aria-labelledby="about-intro-title">
  <div>  <!-- md 以上：照片在左、文字在右；手機：照片在上 -->
    <picture>…</picture>
    <div>
      <h1 id="about-intro-title">Hannah Wang</h1>
      <p>前端工程師，從教育現場走到工程端</p>
      <ul data-testid="about-links">
        <li><a href="https://github.com/…" target="_blank" rel="noopener">GitHub<span class="sr-only">（在新分頁開啟）</span></a></li>
        <li><a href="https://www.linkedin.com/…" target="_blank" rel="noopener">LinkedIn…</a></li>
        <li><a href="mailto:…">Email</a></li>
        <li><a href="/resume">經歷 →</a></li>
      </ul>
    </div>
  </div>
  <hr />
  <div data-testid="about-story">…2–3 個 <p>…</div>
</section>
```

| 項目 | 規格 |
|---|---|
| 照片 | `<picture>`：`avatar.avif` 與 `avatar.webp`，`<img width="128" height="128" fetchpriority="high" alt="{name}">`，桌機 160 px |
| H1 | `profile.name` |
| 一句話身分 | about.md `headline`，`<p>` |
| GitHub、LinkedIn | `profile.social` 依 `type` 找；用 `ExternalLink`。找不到某個 `type` 時該連結不輸出 |
| Email | `href` = `buildMailto(profile.email)`；點擊送 `email_click`，`{ source: 'about' }`（003-AC11） |
| 經歷 | `NuxtLinkLocale to="/resume"`，文案 `home.intro.resume` |
| 分隔線 | `<hr>`，顏色用 `border` token |
| 故事 | `<LazyContentRenderer hydrate-never>` 渲染 about.md 內文（research R1） |

003-AC1：在 375 × 667 視窗下，照片與 H1 的下緣不超過 667 px。

## 3. 最近在做的事（NowList）

```html
<ul>
  <li>
    <span aria-hidden="true">📖</span> 在讀《原子習慣》
    <time datetime="2026-12">2026 年 12 月</time>
  </li>
  …
</ul>
```

- **項目**：依 `pickNowItems` 的順序，最多 3 個 `<li>`。
- **文案**：用 `now.*` 鍵，和首頁泡泡相同。
- **樣式**：月份用 `text-text-muted`、`text-small`。
- **0 筆時**：整個 `<section>` 不輸出（003-AC6）。

## 4. 精選作品（FeaturedProjects、ProjectCard）

### FeaturedProjects

- 標題列右側是「看全部作品 →」，`NuxtLinkLocale to="/projects"`。
- 卡片排成 `<ul>`：桌機 3 欄、平板 2 欄、手機 1 欄（FR-10）。

### ProjectCard（005 共用）

```ts
props: {
  project: Pick<Project, 'path' | 'title' | 'summary' | 'cover' | 'coverAlt' | 'tech'>
  headingLevel?: 'h2' | 'h3'   // 預設 h3
}
```

| 項目 | 規格 |
|---|---|
| 外層 | `<li><article>` |
| 封面 | `<picture>`：AVIF／WebP；`<img loading="lazy" alt="{coverAlt}" width height>`，比例 16:9（005-AC4） |
| 名稱 | `<h3><NuxtLinkLocale :to="path">`。只有名稱是連結，整張卡片不是連結 |
| 說明 | `summary` |
| 技術標籤 | `<ul>`，每個標籤顯示目前語系的名稱（來自 `#tags`）。003 只顯示文字；005 依 005 FR-9 改成「有文章才是連結」 |

## 5. 技術專長（SkillList）

```html
<ul>
  <li><strong>Vue / Nuxt</strong>：Vue 3、Nuxt 4、Nuxt Content</li>
</ul>
```

- 依 `skills.yml` 檔案順序（003-AC8）。
- `items` 中文以「、」連接、英文以 `, ` 連接；冒號中文用「：」、英文用 `: `，依目前語系決定。

## 6. 寫作（WritingList）與演講與分享（TalkList）

### WritingList

```ts
props: { items: WritingItem[] }   // 已經過 sortWriting；006 經歷頁可直接重用
```

```html
<ul>
  <li>2026：<a href="https://…" target="_blank" rel="noopener">系列名稱<span class="sr-only">（在新分頁開啟）</span></a>，Modern Web 組完賽</li>
</ul>
```

- 0 筆時整個 `<section>` 不輸出（003-AC9）。

### TalkList

```html
<ul>
  <li>
    <time datetime="2026-06-29">2026/06/29</time> devfrontier：《題目》
    （<a href="https://…" target="_blank" rel="noopener">簡報…</a>）
  </li>
</ul>
```

- 依 `sortTalks`（新到舊）。
- 有多個連結時以「、」分隔；沒有連結時不輸出括號（003-AC10）。
- 0 筆時整個 `<section>` 不輸出。

## 7. 可以找我聊的事（ServicesSection）

改造後的介面：

```ts
props: {
  source: 'home' | 'about'
  titleKey?: string       // 預設 'home.services.title'
  subtitleKey?: string    // 沒給就不輸出副標
  contactLink?: boolean   // 預設 true：標題列右側「聊聊合作 →」
}
```

- **關於我的用法**：`source="about"`、`titleKey="about.services.title"`、`subtitleKey="about.services.subtitle"`、`:contact-link="false"`。
- **副標**：在 `<h2>` 下方的 `<p>`。
- **卡片**：內容、順序、mailto、新分頁與事件都和 002 §4、§5 相同（003-AC4）。
  - `email_click`：`{ source: 'service_card', topic: id }`
  - `career_form_click`：`{ source: 'about' }`

## 8. 共用函式與元件（給其他功能使用）

| 名稱 | 簽名 | 使用者 |
|---|---|---|
| `formatNowMonth` | `(date: string \| Date, locale: 'zh-TW' \| 'en') => { text: string, datetime: string }` | 003 |
| `pickFeatured` | `(projects: ProjectSummary[], limit = 3) => ProjectSummary[]` | 003 |
| `compareProjects` | `(a, b) => number`：先比 `order`，相同時比 `period` 開始年月（新的在前） | 003、005（列表與上一個／下一個） |
| `useLatestPosts` | `() => { posts: Ref<BlogPostSummary[]> }`：目前語系、非草稿、最新 3 篇 | 002、003 |
| `sortWriting` | `(items: WritingItem[]) => WritingItem[]` | 003、006 |
| `sortTalks` | `(items: Talk[]) => Talk[]` | 003 |
| `useSkills`、`useWriting`、`useTalks` | 讀 `#skills`、`#resume`、`#talks`，並提供 `pick()` | 003；`useWriting` 給 006 |
| `ProjectCard` | 見 §4 | 003、005 |
| `WritingList` | 見 §6 | 003、006 |
| `validateContent` | `(rootDir, { fixtures }) => string[]`：content-validate 模組的檢查函式，回傳錯誤清單 | 003（about、projects）；004 加入文章 |

## 9. 測試專用頁面（只在 `E2E_FIXTURES=1` 的建置）

| 路徑 | 資料 | 用來測 |
|---|---|---|
| `/__e2e/about/now-no-learning` | fixture 近況去掉 learning | 003-AC6（兩行） |
| `/__e2e/about/now-empty` | 近況 0 筆 | 003-AC6（沒有區塊） |
| `/__e2e/about/projects-two` | 前 2 個精選作品 | 003-AC7（兩張） |
| `/__e2e/about/projects-empty` | 0 個精選作品 | 003-AC7（沒有區塊） |
| `/__e2e/about/writing-empty` | 寫作 0 筆 | 003-AC9（沒有區塊） |
| `/__e2e/about/talks-empty` | 演講 0 筆 | 003-AC10（沒有區塊） |

這些頁面用和 `/about` 相同的區塊元件，只換掉資料；由 `modules/e2e-fixtures.ts` 註冊。
