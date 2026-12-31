# 003 關於我：UI Contract

`/about` 與 `/en/about` 輸出的 HTML 結構、元件介面與共用函式。E2E 測試與 005 依這份文件。

## 1. 頁面結構

`<main>` 裡的區塊依下表順序輸出，每個區塊都是 `<section aria-labelledby>`。整頁只有一個 `<h1>`。

| # | `aria-labelledby` | 標題 | 內容 | 輸出條件 |
|---|---|---|---|---|
| 1 | `about-intro-title` | `<h1>` = `profile.name` | 照片、一句話身分、連結列、`<hr>`、故事 | 永遠輸出 |
| 2 | `work-title`（section `id="experience"`） | `<h2>` 工作經歷 | 時間軸 | 永遠輸出（`work` 至少 1 筆） |
| 3 | `skills-title`（`id="skills"`） | `<h2>` 專業技術 | 至少 1 項 | 永遠輸出（`skills.yml` 保證至少 1 筆） |
| 4 | `projects-title`（`id="projects"`） | `<h2>` 精選作品 | 最多 3 張 ProjectCard、「看全部作品 →」 | 永遠輸出（精選作品預期都有） |
| 5 | `talks-title`（`id="talks"`） | `<h2>` 內外部演講 | 活動清單 | 永遠輸出（演講預期都有） |
| 6 | `writing-title`（`id="writing"`） | `<h2>` 寫作 | 系列文清單 | 永遠輸出（寫作預期都有） |
| 7 | `community-title`（`id="community"`） | `<h2>` 社群與證照 | 志工清單、證照清單 | 永遠輸出（志工與證照預期都有，FR-7b） |
| 8 | `services-title`（`id="services"`） | `<h2>` 提供的服務 | 副標 + ServiceCard + ServiceDialog（002 §4） | 永遠輸出 |

- 頁面 head：
  - `<title>`：`關於我 · Hannah Wang`。用 `useHead({ title: about.title })`，「· Hannah Wang」由 layout 的 titleTemplate 加上。
  - `description`：about.md 的 `description`。
  - `contentSources`：見 spec FR-10。
- 版面：單欄，最大寬度和首頁相同（`max-w-5xl`）。
- 錨點（FR-11）：`<section>` 帶上表括號裡的 `id`；`<section>` 加 `scroll-margin-top`，值等於導覽列高度，錨點跳轉時 H2 不被蓋住（003-AC16）。元件（FeaturedProjects、ServicesSection）的 `id` 由頁面以 prop 或外層包裝傳入，不寫死在元件裡。

## 2. 開頭介紹與故事（寫在 `pages/about.vue`）

```html
<section aria-labelledby="about-intro-title">
  <div>  <!-- md 以上：照片在左、文字在右；手機：照片在上 -->
    <img />
    <div>
      <h1 id="about-intro-title">Hannah Wang</h1>
      <p>前端工程師，從教育現場走到工程端</p>
      <ul data-testid="about-links">
        <li><a href="https://github.com/…" target="_blank" rel="noopener">GitHub<span class="sr-only">（在新分頁開啟）</span></a></li>
        <li><a href="https://www.linkedin.com/…" target="_blank" rel="noopener">LinkedIn…</a></li>
        <li><a href="mailto:…">Email</a></li>
      </ul>
    </div>
  </div>
  <hr />
  <div data-testid="about-story">…2–4 個 <p>…</div>
</section>
```

| 項目 | 規格 |
|---|---|
| 照片 | `<img src="avatar.webp"`（2026-12-29 改為只用 WebP）`width="128" height="128" fetchpriority="high" alt="{name}">`，桌機 160 px |
| H1 | `profile.name` |
| 一句話身分 | about.md `headline`，`<p>` |
| GitHub、LinkedIn | `profile.social` 依 `type` 找；用 `ExternalLink`。找不到某個 `type` 時該連結不輸出 |
| Email | `href` = `buildMailto(profile.email)`；點擊送 `email_click`，`{ source: 'about' }`（003-AC11） |
| 分隔線 | `<hr>`，顏色用 `border` token |
| 故事 | `<LazyContentRenderer hydrate-never>` 渲染 about.md 內文（research R1） |

003-AC1：在 375 × 667 視窗下，照片與 H1 的下緣不超過 667 px。

## 3. 工作經歷

```html
<section aria-labelledby="work-title">
  <h2 id="work-title">工作經歷</h2>
  <ol data-testid="work-list">
    <li data-testid="work-item" data-current="true">
      <h3>前端工程師<span aria-hidden="true"> · </span>某公司</h3>
      <p><time datetime="2023-04">2023/04</time> – 至今</p>
      <ul><li>成果一</li><li>成果二</li></ul>
      <span aria-hidden="true">…線與圓點…</span>
    </li>
  </ol>
</section>
```

- 用 `<ol>`，依 `sortWork`。樣式用 Tailwind utility 寫在 template，顏色只用 tokens。線和圓點是 `<li>` 最後的 `<span aria-hidden="true">`，用 border 畫。
- 版面（FR-2a）：
  - 手機：單欄。左側直線與圓點，右邊依序是職稱 · 公司、年月、成果。
  - 768 px 以上：每筆 `<li>` 改成三欄 grid。年月放左欄（右對齊），線與圓點在中間，職稱、公司、成果在右欄。年月的 DOM 順序不變（仍在 `<h3>` 後面），只用 grid 移位置，螢幕閱讀器的讀取順序不受影響。
  - 不再需要 `wide` custom variant（原本是為了列印）；改用一般的 `md:`。
- 最後一筆不畫往下的直線（只有 1 筆時只有圓點，FR-2a）。
- 目前在職（沒有 `end`）的那筆加 `data-current="true"`。
- 有 `end` 時輸出 `<time datetime="YYYY-MM">`；沒有時輸出 `about.work.present`。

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

## 5. 專業技術（寫在 `pages/about.vue`）

```html
<ul>
  <li><strong>Vue / Nuxt</strong>：Vue 3、Nuxt 4、Nuxt Content</li>
</ul>
```

- 依 `skills.yml` 檔案順序（003-AC8）。
- `items` 中文以「、」連接、英文以 `, ` 連接；冒號中文用「：」、英文用 `: `，依目前語系決定。

## 6. 內外部演講與寫作（寫在 `pages/about.vue`）

### 寫作

資料：`useWriting()`，已經過 `sortWriting`。

```html
<ul>
  <li>2026：<a href="https://…" target="_blank" rel="noopener">系列名稱<span class="sr-only">（在新分頁開啟）</span></a>，Modern Web 組完賽</li>
</ul>
```

### 內外部演講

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

## 6a. 社群與證照（寫在 `pages/about.vue`，原 006 contracts §5、§6）

資料：`resume.volunteer`、`resume.certifications`，分別經過 `sortVolunteer`、`sortCertifications`。


```html
<section aria-labelledby="community-title">
  <h2 id="community-title">社群與證照</h2>
  <h3>社群志工</h3>                       <!-- 志工 ≥ 1 筆才輸出 -->
  <ul data-testid="volunteer-list">
    <li>COSCUP · 議程主持（2023–2025、2021）<p>說明</p></li>
  </ul>
  <h3>證照</h3>
  <ul data-testid="certification-list">
    <li>某證照 · 某單位（<time datetime="2024-05">2024/05</time>）<a …>驗證<span class="sr-only">（在新分頁開啟）</span></a></li>
  </ul>
</section>
```

- 標題鍵依 FR-7b：H2 固定用 `about.community.title`；H3 小標用 `about.community.volunteer`、`about.community.certifications`。
- 某一邊 0 筆時，那邊的 `<h3>` 和 `<ul>` 都不輸出（FR-7b）。
- 驗證連結用 `ExternalLink`（新分頁、`rel="noopener"`）。

## 7. 提供的服務（ServicesSection）

```ts
props: {
  source: 'home' | 'about'
  titleKey?: string       // 預設 'home.services.title'
  subtitleKey?: string    // 沒給就不輸出副標
  contactLink?: boolean   // 預設 true：標題列右側「聊聊合作 →」
}
```

- **關於我的用法**：`source="about"`、`titleKey="about.services.title"`、`subtitleKey="about.services.subtitle"`、`:contact-link="false"`。
- **卡片與服務視窗**：同 002 contracts §4、§5（003-AC4）；事件的 `source` 是 `about`。

## 8. 共用函式與元件（給其他功能使用）

| 名稱 | 簽名 | 使用者 |
|---|---|---|
| `pickFeatured` | `(projects: ProjectSummary[], limit = 3) => ProjectSummary[]` | 003 |
| `compareProjects` | `(a, b) => number`：先比 `order`，相同時比 `period` 開始年月（新的在前） | 003、005（列表與上一個／下一個） |
| `sortWriting`、`sortTalks` | 見 data-model | 003 |
| `sortWork`、`sortVolunteer`、`sortCertifications`、`formatYearMonth` | 見 data-model（`app/utils/resume.ts`，原 006） | 003 |
| `useSkills`、`useWriting`、`useTalks` | 讀 `#skills`、`#resume`、`#talks`，並提供 `pick()` | 003 |
| `ProjectCard` | 見 §4 | 003、005 |
| `validateContent` | `(rootDir, { fixtures }) => string[]`：content-validate 模組的檢查函式，回傳錯誤清單 | 003（about、projects）；004 加入文章 |

**刪除**：`formatNowMonth`、`NowList`（003 不再使用）。`useLatestPosts` 只剩 002 使用。

## 9. 測試專用頁面（只在 `E2E_FIXTURES=1` 的建置）

| 路徑 | 資料 | 用來測 |
|---|---|---|

`now-no-learning`、`now-empty` 刪除。

這些頁面用和 `/about` 相同的區塊元件，只換掉資料；由 `modules/e2e-fixtures.ts` 註冊。
