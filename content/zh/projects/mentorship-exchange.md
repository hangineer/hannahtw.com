---
title: The Mentorship 技能交換平台
summary: 讓約 120 位曼陀號成員張貼需求、用專長交換專長的志工專案。
cover: /images/projects/mentorship-exchange
coverAlt: 技能交換平台首頁截圖：藍色海底插畫背景，中間是燈塔標誌、標語「在航程上，結伴學習不孤單」與「開始尋找夥伴」按鈕，右側有一個放大鏡般的圓形鏡頭
category: [community]
tech: [nextjs, react, typescript]
period: 2026-08 – 2026-10
role: 初始架構、前端與 API 開發（團隊專案）
featured: true
order: 1
links:
  - label: 網站
    url: https://thementorship.tw/exchange
  - label: GitHub
    url: https://github.com/thementorship-tw/thementorship-exchange-app
---

## 背景

The Mentorship 曼陀號的成員各有專長。這個平台讓大家張貼自己想學和能教的內容，找到可以互相交換的夥伴。平台由志工團隊開發，只開放給當屆約 120 位成員使用。

## 我的角色

這是團隊專案，我主要負責：

- 初始架構：Next.js、Drizzle ORM、Turso，以及 GitHub Actions CI
- 首頁的視覺與動畫
- 登入流程：以 Auth.js 實作 Google 登入、白名單驗證、登入錯誤說明
- 交換列表：列表 API、篩選介面、分頁與自動更新

其他功能由團隊夥伴一起完成。

## 技術挑戰與解法

### 隨時有新貼文，翻頁不能重複或漏掉

用頁碼分頁時，只要翻頁途中有人發文，後面的資料就會往後移，使用者會看到重複的貼文。所以列表採用 keyset 分頁：用「時間 + id」記住上一頁的最後一筆，下一頁從那裡接著拿，不受新貼文影響。

### 自動更新，但不打斷閱讀

列表會在背景檢查有沒有新內容。使用者停在頂端時直接換上新的列表；已經往下捲時只顯示提示，由使用者決定什麼時候更新。

### 只讓成員登入

Google 登入只能確認「這個人是誰」，不能確認「是不是成員」。所以登入時會再比對成員白名單，沒通過或登入失敗時，依原因顯示不同的說明，讓使用者知道下一步該做什麼。

### 避免資料庫結構和程式碼不同步

多人同時開發時，很容易改了 schema 卻忘記附上 migration。CI 會重新產生一次 migration，和提交的內容不同就擋下來。

## 成果

- 平台已上線，開放給第八屆成員使用
- 團隊後續的功能都在同一套架構與 CI 上開發
