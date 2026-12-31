# 006 經歷：UI Contract

> **已被 003 取代（2026-12-30）**，見 [006 spec](../spec.md) 開頭說明。

`/resume` 與 `/en/resume` 輸出的 HTML 結構與列印規則。E2E 測試依這份文件撰寫；資料格式見 [data-model.md](../data-model.md)。

## 1. 頁面結構

`<main>` 裡依下表順序輸出，每個區塊都是 `<section aria-labelledby>`。整頁只有一個 `<h1>`。頁面上沒有任何 PDF 連結。

| # | `aria-labelledby` | 標題 | 內容 | 輸出條件 |
|---|---|---|---|---|
| 1 | `resume-title` | `<h1>` = `profile.name` | 期望職位、年資 | 永遠輸出 |
| 2 | `work-title` | `<h2>` 工作經歷 | 時間軸 | 永遠輸出（`work` 至少 1 筆） |
| 3 | `talks-title` | `<h2>` 內外部演講 | 003 的 TalkList | `talks.yml` ≥ 1 筆 |
| 4 | `writing-title` | `<h2>` 寫作 | 003 的 WritingList | `writing` ≥ 1 筆 |
| 5 | `volunteer-title` | `<h2>` 志工經歷 | 志工清單 | `volunteer` ≥ 1 筆 |
| 6 | `certifications-title` | `<h2>` 證照 | 證照清單 | `certifications` ≥ 1 筆 |

- `<title>`：`經歷 · Hannah Wang`（`useHead({ title: t("resume.title") })`）。
- `description`：locales `resume.description`。
- `contentSources`：`["data/resume.yml", "data/talks.yml"]`（research R4）。
- 版面：單欄，`max-w-5xl`，和其他頁相同。

## 2. 標題列（FR-1）

```html
<section aria-labelledby="resume-title">
  <h1 id="resume-title">Hannah Wang</h1>
  <p>前端工程師<span aria-hidden="true"> · </span>6 年經驗</p>
</section>
```

- 年資文字來自 `t("resume.years", years)`：英文用 vue-i18n 的複數寫法，1 年用單數（FR-1）。

## 3. 工作經歷（FR-3、FR-3a）

```html
<section aria-labelledby="work-title">
  <h2 id="work-title">工作經歷</h2>
  <ol data-testid="work-list">
    <li data-testid="work-item" data-current="true">
      <h3>前端工程師<span> · </span>某公司</h3>
      <p><time datetime="2023-04">2023/04</time> – 至今</p>
      <ul><li>成果一</li><li>成果二</li></ul>
    </li>
  </ol>
</section>
```

- 用 `<ol>`。樣式都用 Tailwind utility 寫在 template。時間軸的線和圓點是 `<li>` 最後的 `<span aria-hidden="true">`，用 border 畫（瀏覽器預設不印背景色，用 border 才印得出來）；顏色只用 tokens。
- 版面（FR-3a）：
  - 手機：單欄。左側直線與圓點，右邊依序是職稱 · 公司、年月、成果。
  - `wide:`（`tokens.css` 的 `@custom-variant`，768 px 以上或列印）：每筆 `<li>` 改成三欄 grid。年月放左欄（右對齊），線與圓點在中間，職稱、公司、成果在右欄。年月的 DOM 順序不變（仍在 `<h3>` 後面），只用 grid 移位置，螢幕閱讀器的讀取順序不受影響。
  - 列印的紙張寬度不到 768 px，所以 `wide` 同時包含 `print`，列印時才會用三欄。
- 目前在職（沒有 `end`）的那筆加 `data-current="true"`
- 有 `end` 時輸出 `<time datetime="YYYY-MM">`；沒有時輸出文字「至今」／「Present」。

## 4. 寫作與內外部演講（WritingList、TalkList，FR-4、FR-4a）

直接使用 003 的 `WritingList`、`TalkList`（003 contracts §6），資料來自 `useWriting()`、`useTalks()`。006 不改這兩個元件。

## 5. 證照（FR-5）

```html
<section aria-labelledby="certifications-title">
  <h2 id="certifications-title">證照</h2>
  <ul data-testid="certification-list">
    <li>某證照 · 某單位（<time datetime="2024-05">2024/05</time>）<a …>驗證<span class="sr-only">（在新分頁開啟）</span></a></li>
  </ul>
</section>
```

- 驗證連結用現有的 `ExternalLink`（新分頁、`rel="noopener"`）。

## 6. 志工經歷（FR-5a）

```html
<section aria-labelledby="volunteer-title">
  <h2 id="volunteer-title">志工經歷</h2>
  <ul data-testid="volunteer-list">
    <li>COSCUP · 議程組志工（2024、2023）<p>說明</p></li>
  </ul>
</section>
```

## 7. 列印（FR-6、006-AC2）

| 規則 | 對象 | 位置 |
|---|---|---|
| `display: none` | `[data-print-hide]`：layout 的 `<header>`、`<footer>`、跳到主要內容連結 | `assets/css/base.css` |
| 顏色變數換成淺色主題的值 | `:root`、`[data-theme]`（內容和 `[data-theme="light"]` 相同，由 `tests/unit/printTokens.test.ts` 比對） | `assets/css/tokens.css` |
| `break-inside: avoid`（`print:break-inside-avoid`） | `[data-testid="work-item"]`、證照與志工的 `<li>` | `app/pages/resume.vue` |

**給其他功能**：008 的 Cookie 橫幅要加上 `data-print-hide` 屬性，列印時才會被隱藏。

## 8. 共用函式（`app/utils/resume.ts`）

| 函式 | 說明 |
|---|---|
| `formatYearMonth(ym, lang)` | `2023/04`／`Apr 2023` |
| `sortWork`、`sortCertifications`、`sortVolunteer` | 規則見 data-model |

## 9. locales 新增的 key

| key | zh-TW | en |
|---|---|---|
| `resume.title` | 經歷 | Resume |
| `resume.description` | Hannah 的工作經歷、寫作、演講、證照與志工經歷。 | Hannah's work experience, writing, talks, certifications and volunteering. |
| `resume.years` | {n} 年經驗 | {n} year of experience \| {n} years of experience |
| `resume.present` | 至今 | Present |
| `resume.work.title` | 工作經歷 | Work experience |
| `resume.certifications.title` | 證照 | Certifications |
| `resume.certifications.verify` | 驗證 | Verify |
| `resume.volunteer.title` | 志工經歷 | Volunteering |

「寫作」「內外部演講」標題沿用 003 的 `about.writing.title`、`about.talks.title`。

## 10. 事件

經歷頁不送出任何自訂事件（`resume_download` 已隨 PDF 下載一起移除）。
