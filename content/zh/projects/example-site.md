---
# 範例作品：用來在 pnpm dev 預覽作品列表與詳細頁。作品沒有 draft 欄位，正式建置也會輸出；上線前請改成真的作品或刪掉
# （連同 content/en/projects/example-site.md 與 public/images/projects/example-site.{avif,webp,jpg}）
title: 個人網站 hannahtw.com
summary: 用 Nuxt 4 打造的中英雙語個人網站，使用 SDD 開發，兼顧無障礙與效能。
cover: /images/projects/example-site
coverAlt: hannahtw.com 首頁截圖：深藍底，有 Hannah 的大頭照、自我介紹與導覽列
category: [design]
tech: [nuxt, vue, a11y]
period: 2026-11 – 至今
role: 設計、開發與內容
featured: true
order: 2
links:
  - label: 網站
    url: https://hannahtw.com
---

## 背景

想要一個地方整理自己的經歷、作品與文章，讓招募方和技術同好都能快速找到想看的內容。原本的資料分散在 LinkedIn、簡報和筆記裡，沒有一個統一的入口。

## 我的角色

一個人負責全部：撰寫規格、設計視覺與 tokens、前端開發、撰寫內容，以及部署與維運。

## 技術挑戰與解法

### 在 JS 預算內加功能

每頁的 JS 有固定上限。每加一個功能，就用 Lighthouse 量一次，找出變大的原因：

- 沒有互動的區塊不 hydrate，瀏覽器就不必下載那些元件
- 需要的資料在建置時算好，寫進頁面，不在瀏覽器端查詢

```ts
// 範例：只查需要的欄位，payload 比較小
const tags = await queryCollection("blog_zh").select("tags").all()
```

### 中英雙語

兩種語言的內容分開放，但共用同一份版面與驗證規則，缺欄位或格式錯時建置直接失敗。

## 成果

- 每頁 Lighthouse 效能、無障礙、最佳做法、SEO 都在 95 分以上
- 每條驗收標準都有對應的自動測試
