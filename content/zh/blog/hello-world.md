---
# 假文章：用來在 pnpm dev 預覽文章列表與文章頁。draft: true 時正式建置不會輸出；要刪掉或改成正式文章前請確認
title: 用 Nuxt 架個人網站的第一篇筆記
description: 這是一篇暫時的假文章，用來預覽文章列表、目錄、程式碼區塊與分享功能。
date: 2026-12-16
tags: [nuxt, vue]
draft: true
---

這是一篇假文章，內容只是為了看排版。正式上線前會換成真的文章。

## 為什麼用 Nuxt

靜態網站產生（SSG）讓每一頁在建置時就變成 HTML，打開很快，也方便搜尋引擎讀取。

- 文章用 Markdown 寫，放在 `content/` 資料夾
- 中英文各一份，網址分別是 `/blog/...` 和 `/en/blog/...`
- 部署到 Cloudflare，不需要伺服器

### 一段程式碼

```ts
export default defineNuxtConfig({
  modules: ["@nuxt/content", "@nuxtjs/i18n"],
})
```

## 接下來

> 先把骨架做好，內容慢慢補。

更多關於我的介紹在[關於我](/about)。
