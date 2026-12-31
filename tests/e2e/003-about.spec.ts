import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"
import { collectTrack, gotoHydrated, openServiceDialog, readFrontMatter, readYaml } from "./helpers"

// specs/003-about/spec.md 驗收標準；測試名稱以驗收編號開頭（憲章 V）
// 測試用的建置會設定 E2E_FIXTURES=1：經歷、作品改用 tests/fixtures/ 裡的測試資料；
// 服務卡片用正式的 data/services.yml，測試讀同一份檔案來比對。

const EMAIL = "hanforwork896@gmail.com"
const readJson = (path: string) => JSON.parse(readFileSync(path, "utf8")) as unknown
const profile = readYaml<{
  name: { zh: string; en: string }
  social: { type: string; url: string }[]
}>("data/profile.yml")

test.describe("003 頭部與故事", () => {
  test("003 頁面可以開啟，標題來自 about.md", async ({ page }) => {
    const res = await page.goto("/about")
    expect(res?.status()).toBe(200)
    await expect(page).toHaveTitle("關於我 · Hannah Wang")
  })

  test("003-AC1 手機第一個畫面有照片與 H1（姓名）；頭部只有 GitHub、LinkedIn、Email", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto("/about")
    const intro = page.locator("section[aria-labelledby=about-intro-title]")
    const photo = intro.locator("img")
    const h1 = page.getByRole("heading", { level: 1 })
    await expect(photo).toBeVisible()
    await expect(h1).toHaveText(profile.name.zh)
    for (const el of [photo, h1]) {
      const box = await el.boundingBox()
      expect(box!.y + box!.height).toBeLessThanOrEqual(667)
    }
    await expect(intro.getByTestId("about-headline")).toHaveText(
      readFrontMatter<{ headline: string }>("content/zh/about.md").headline,
    )

    // 連結依序：GitHub、LinkedIn、Email；沒有經歷連結
    const links = intro.getByTestId("about-links").getByRole("link")
    const social = (type: string) => profile.social.find((x) => x.type === type)!.url
    await expect(links).toHaveCount(3)
    const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))
    expect(hrefs).toEqual([social("github"), social("linkedin"), `mailto:${EMAIL}`])
    for (const i of [0, 1]) {
      await expect(links.nth(i)).toHaveAttribute("target", "_blank")
      await expect(links.nth(i)).toHaveAttribute("rel", /noopener/)
    }
    await expect(page.locator('main a[href$="/resume"]')).toHaveCount(0)
  })

  test("003-AC11 點頭部的 Email 送出一次 email_click（source: about）", async ({ page }) => {
    const events = await collectTrack(page)
    await gotoHydrated(page, "/about")
    const email = page.getByTestId("about-links").getByRole("link", { name: "Email" })
    await expect(email).toHaveAttribute("href", `mailto:${EMAIL}`)
    await email.click()
    expect(await events()).toEqual([{ event: "email_click", props: { source: "about" } }])
  })

  test("003-FR1a 分隔線在頭部與故事之間，故事有 2–4 段", async ({ page }) => {
    await page.goto("/about")
    const intro = page.locator("section[aria-labelledby=about-intro-title]")
    const result = await intro.evaluate((section) => {
      const hr = section.querySelector("hr")
      const links = section.querySelector("[data-testid=about-links]")
      const story = section.querySelector("[data-testid=about-story]")
      const follows = (a: Node | null, b: Node | null) =>
        !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
      return {
        order: follows(links, hr) && follows(hr, story),
        paragraphs: story?.querySelectorAll("p").length ?? 0,
      }
    })
    expect(result.order).toBe(true)
    expect(result.paragraphs).toBeGreaterThanOrEqual(2)
    expect(result.paragraphs).toBeLessThanOrEqual(4)
  })
})

type Localized = { zh: string; en: string }
const services =
  readYaml<{ id: string; title: Localized; action: string; url?: string }[]>("data/services.yml")

test.describe("003 可以找我聊的事", () => {
  test("003-AC4 卡片同 data/services.yml，開視窗與聯絡行為同首頁（source: about）", async ({
    page,
    context,
  }) => {
    const zh = readJson("locales/zh-TW.json") as { about: { services: Record<string, string> } }
    const events = await collectTrack(page)
    await context.route("https://docs.google.com/**", (route) => route.fulfill({ body: "form" }))
    await gotoHydrated(page, "/about")

    const section = page.locator("section[aria-labelledby=services-title]")
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(zh.about.services.title!)
    await expect(section.getByText(zh.about.services.subtitle!)).toBeVisible()
    await expect(section.getByRole("link", { name: "聊聊合作 →" })).toHaveCount(0)
    const cards = section.getByRole("listitem")
    await expect(cards).toHaveCount(services.length)
    await expect(cards.getByRole("heading", { level: 3 })).toHaveText(
      services.map((s) => s.title.zh),
    )

    // 同 002-AC7：開視窗，mailto 帶主旨，送出 email_click
    const speaking = await openServiceDialog(page, "speaking-hosting", "/about")
    const cta = speaking.getByTestId("service-cta")
    await expect(cta).toHaveAttribute(
      "href",
      `mailto:${EMAIL}?subject=${encodeURIComponent("講者與主持")}`,
    )
    await cta.click()
    await page.keyboard.press("Escape")
    await expect(speaking).toBeHidden()

    // 同 002-AC8：職涯諮詢在新分頁開表單，送出 career_form_click（source: about）
    const career = services.find((s) => s.action === "url")!
    const form = (await openServiceDialog(page, career.id)).getByTestId("service-cta")
    await expect(form).toHaveAttribute("href", career.url!)
    await expect(form).toHaveAttribute("target", "_blank")
    await expect(form).toHaveAttribute("rel", /noopener/)
    const popup = context.waitForEvent("page")
    await form.click()
    await (await popup).close()

    expect(await events()).toEqual(
      expect.arrayContaining([
        { event: "service_open", props: { source: "about", topic: "speaking-hosting" } },
        { event: "email_click", props: { source: "service_card", topic: "speaking-hosting" } },
        { event: "service_open", props: { source: "about", topic: career.id } },
        { event: "career_form_click", props: { source: "about" } },
      ]),
    )
  })

  test("003-AC4 英文版 mailto 主旨用英文名稱", async ({ page }) => {
    const s = services.find((x) => x.id === "speaking-hosting")!
    const dialog = await openServiceDialog(page, "speaking-hosting", "/en/about")
    await expect(dialog.getByTestId("service-cta")).toHaveAttribute(
      "href",
      `mailto:${EMAIL}?subject=${encodeURIComponent(s.title.en)}`,
    )
  })
})
test.describe("003 精選作品", () => {
  test("003-AC5 精選作品依 order 顯示前 3 個，「看全部作品」連到 /projects", async ({ page }) => {
    // fixtures：A（order 1）、B（order 2，2024-03 起）、C（order 2，2022-01 起）、D（order 5）都是精選
    await page.goto("/about")
    const section = page.locator("section[aria-labelledby=projects-title]")
    const cards = section.getByRole("listitem").filter({ has: page.getByRole("article") })
    await expect(cards).toHaveCount(3)
    await expect(cards.getByRole("heading", { level: 3 })).toHaveText([
      "測試作品 A",
      "測試作品 B",
      "測試作品 C",
    ])
    await expect(cards.first().getByRole("link", { name: "測試作品 A" })).toHaveAttribute(
      "href",
      "/projects/fixture-a",
    )
    const cover = cards.first().locator("img")
    await expect(cover).toHaveAttribute("alt", "測試封面")
    await expect(cover).toHaveAttribute("loading", "lazy")
    await expect(section.getByRole("link", { name: "看全部作品 →" })).toHaveAttribute(
      "href",
      "/projects",
    )

    await page.goto("/en/about")
    await expect(
      page
        .locator("section[aria-labelledby=projects-title]")
        .getByRole("link", { name: "All projects →" }),
    ).toHaveAttribute("href", "/en/projects")
  })
})

// ── 第二版：技術專長、寫作、內外部演講（fixtures：tests/fixtures/data/）──
type L10n = { zh: string; en: string }
const skills = readYaml<{ label: L10n; items: (string | L10n)[] }[]>(
  "tests/fixtures/data/skills.yml",
)

test.describe("003 技術專長、寫作、內外部演講", () => {
  test("003-AC8 技術專長依檔案順序，類別為粗體", async ({ page }) => {
    for (const lang of ["zh", "en"] as const) {
      await page.goto(lang === "zh" ? "/about" : "/en/about")
      const items = page.locator("section[aria-labelledby=skills-title] li")
      await expect(items).toHaveCount(skills.length)
      await expect(items.locator("strong")).toHaveText(skills.map((s) => s.label[lang]))
      const [colon, sep] = lang === "zh" ? ["：", "、"] : [": ", ", "]
      await expect(items).toHaveText(
        skills.map(
          (s) =>
            s.label[lang] +
            colon +
            s.items.map((x) => (typeof x === "string" ? x : x[lang])).join(sep),
        ),
      )
    }
  })

  test("003-AC9 寫作依檔案順序、不顯示年份，連結新分頁開啟", async ({ page }) => {
    await page.goto("/about")
    const items = page.locator("section[aria-labelledby=writing-title] li")
    await expect(items).toHaveText([
      /^測試系列 2025（在新分頁開啟），測試佳作$/,
      /^測試系列 2026（在新分頁開啟），測試完賽$/,
      /^測試系列 2024（在新分頁開啟）$/,
    ])
    for (const a of await items.getByRole("link").all()) {
      await expect(a).toHaveAttribute("target", "_blank")
      await expect(a).toHaveAttribute("rel", /noopener/)
    }
    await expect(items.first().getByRole("link")).toHaveAttribute(
      "href",
      "https://example.com/2025",
    )
  })

  test("003-AC10 演講依日期新到舊，日期依語系格式；沒有連結時不輸出括號", async ({ page }) => {
    await page.goto("/about")
    const items = page.locator("section[aria-labelledby=talks-title] li")
    await expect(items).toHaveText([
      "2026/06/29 測試研討會：測試題目 B",
      "2025/12/11 測試讀書會：測試題目 A（簡報（在新分頁開啟））",
    ])
    const datetimes = await items
      .locator("time")
      .evaluateAll((els) => els.map((el) => el.getAttribute("datetime")))
    expect(datetimes).toEqual(["2026-06-29", "2025-12-11"])
    await expect(items.first().getByRole("link")).toHaveCount(0)
    const slides = items.nth(1).getByRole("link")
    await expect(slides).toHaveAttribute("href", "https://example.com/slides")
    await expect(slides).toHaveAttribute("target", "_blank")
    await expect(slides).toHaveAttribute("rel", /noopener/)

    await page.goto("/en/about")
    await expect(page.locator("section[aria-labelledby=talks-title] li time")).toHaveText([
      "Jun 29, 2026",
      "Dec 11, 2025",
    ])
  })
})

// ── 頁面結構（contracts §1）──
test("003-AC14 頁面結構：單一 h1，區塊依新順序，沒有近況與最新文章，標題層級不跳號", async ({
  page,
}) => {
  await page.goto("/about")
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
  const order = await page
    .locator("main section[aria-labelledby]")
    .evaluateAll((els) => els.map((el) => el.getAttribute("aria-labelledby")))
  expect(order).toEqual([
    "about-intro-title",
    "work-title",
    "skills-title",
    "projects-title",
    "talks-title",
    "writing-title",
    "community-title",
    "services-title",
  ])
  await expect(page.locator("#now-title, #posts-title")).toHaveCount(0)

  const levels = await page
    .locator("main")
    .evaluate((main) =>
      [...main.querySelectorAll("h1, h2, h3, h4, h5, h6")].map((h) => Number(h.tagName[1])),
    )
  levels.forEach((level, i) => {
    if (i > 0) expect(level - levels[i - 1]!).toBeLessThanOrEqual(1)
  })
})

// ── 2026-12-30 改版：經歷併入關於我（fixtures：tests/fixtures/data/resume.yml）──
const en = readJson("locales/en.json") as {
  about: { work: { title: string }; community: Record<string, string> }
}

test.describe("003 工作經歷、社群與證照", () => {
  test("003-AC3 工作經歷依時間倒序，每筆有公司、職稱、起訖年月與 2～5 點成果", async ({ page }) => {
    await page.goto("/about")
    const section = page.locator("section#experience")
    await expect(section.getByRole("heading", { level: 2 })).toHaveText("工作經歷")
    const items = section.getByTestId("work-item")
    await expect(items).toHaveCount(3)
    await expect(items.locator("h3")).toHaveText([
      /現職公司.*現職職稱/,
      /中間公司.*中間職稱/,
      /最早公司.*最早職稱/,
    ])
    for (let i = 0; i < 3; i++) {
      const count = await items.nth(i).locator("ul > li").count()
      expect(count).toBeGreaterThanOrEqual(2)
      expect(count).toBeLessThanOrEqual(5)
    }
    await expect(items.nth(1).locator("ul > li")).toHaveCount(5)

    // 有 url 的公司名稱連到官網（新分頁），沒有 url 的是純文字
    const companyLink = items.nth(0).locator("h3 a")
    await expect(companyLink).toHaveAttribute("href", "https://example.com/current")
    await expect(companyLink).toHaveAttribute("target", "_blank")
    await expect(items.nth(1).locator("h3 a")).toHaveCount(0)

    // 現職沒有 end：顯示「至今」，而且只有這筆有 data-current
    await expect(items.nth(0)).toContainText("2023/04")
    await expect(items.nth(0)).toContainText("至今")
    await expect(items.nth(0)).toHaveAttribute("data-current", "true")
    await expect(items.nth(1)).not.toHaveAttribute("data-current", "true")
    await expect(items.nth(1).locator("time").first()).toHaveAttribute("datetime", "2020-07")
    await expect(items.nth(1).locator("time").last()).toHaveAttribute("datetime", "2023-03")
    await expect(items.nth(1)).toContainText("2020/07")

    // FR-2a：最後一筆沒有往下的直線
    const lines = await items.evaluateAll((els) =>
      els.map((el) => {
        const line = el.querySelector("[data-timeline-line]")
        return !!line && getComputedStyle(line).display !== "none"
      }),
    )
    expect(lines).toEqual([true, true, false])

    await page.goto("/en/about")
    const current = page.getByTestId("work-item").first()
    await expect(page.locator("#work-title")).toHaveText(en.about.work.title)
    await expect(current).toContainText("Apr 2023")
    await expect(current).toContainText("Present")
  })

  test("003-AC12 社群與證照：H2 下依序 H3 社群志工、H3 證照，各自新到舊", async ({ page }) => {
    await page.goto("/about")
    const section = page.locator("section#community")
    await expect(section.locator("h2")).toHaveText("社群與證照")
    const order = await section.evaluate((el) =>
      [...el.querySelectorAll("h3, [data-testid]")].map(
        (n) => n.getAttribute("data-testid") ?? `${n.tagName}:${n.textContent?.trim()}`,
      ),
    )
    expect(order).toEqual(["H3:社群志工", "volunteer-list", "H3:證照", "certification-list"])

    const volunteer = section.getByTestId("volunteer-list").locator("> li")
    await expect(volunteer).toHaveCount(2)
    await expect(volunteer.nth(0)).toContainText("新活動")
    await expect(volunteer.nth(0)).toContainText("新職務")
    await expect(volunteer.nth(1)).toContainText("舊活動")
    // highlights 每點一行；沒有 highlights 的那筆不輸出清單
    await expect(volunteer.nth(1).locator("ul > li")).toHaveText(["舊活動說明一", "舊活動說明二"])
    await expect(volunteer.nth(0).locator("ul")).toHaveCount(0)

    const certs = section.getByTestId("certification-list").locator("> li")
    await expect(certs).toHaveCount(2)
    await expect(certs.nth(0)).toContainText("新證照")
    await expect(certs.nth(0).locator("time")).toHaveAttribute("datetime", "2024-11")
    await expect(certs.nth(0)).toContainText("2024/11")
    await expect(certs.nth(1)).toContainText("舊證照")
    const link = certs.nth(0).locator("a")
    await expect(link).toHaveAttribute("href", "https://example.com/cert")
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", /noopener/)
    await expect(certs.nth(1).locator("a")).toHaveCount(0)
  })

  test("003-AC15 志工連續年份合併成區間", async ({ page }) => {
    await page.goto("/about")
    await expect(page.getByTestId("volunteer-list").locator("> li").first()).toContainText(
      "2023–2025、2021",
    )
    await page.goto("/en/about")
    await expect(page.locator("#community-title")).toHaveText(en.about.community.title!)
    await expect(page.getByTestId("volunteer-list").locator("> li").first()).toContainText(
      "2023–2025, 2021",
    )
  })

  test("003-AC16 用錨點開啟時，區塊標題在畫面內、不被導覽列蓋住", async ({ page }) => {
    for (const [url, title] of [
      ["/about#experience", "#work-title"],
      ["/en/about#talks", "#talks-title"],
    ] as const) {
      await page.goto(url)
      // hydrate 後 Nuxt 才捲到錨點（平滑捲動），等到位置穩定再量
      await expect(async () => {
        const h2 = (await page.locator(title).boundingBox())!
        const header = (await page.locator("header").first().boundingBox())!
        expect(h2.y).toBeGreaterThanOrEqual(Math.max(0, header.y + header.height))
        expect(h2.y).toBeLessThan(100)
      }).toPass()
    }
    for (const id of [
      "experience",
      "skills",
      "projects",
      "talks",
      "writing",
      "community",
      "services",
    ])
      await expect(page.locator(`main section#${id}`)).toHaveCount(1)
  })

  test("003-AC13 /resume 不存在，導覽列沒有「經歷」", async ({ page }) => {
    for (const url of ["/resume", "/en/resume"]) {
      const res = await page.goto(url)
      expect(res?.status()).toBe(404)
    }
    await page.goto("/about")
    await expect(page.getByRole("link", { name: "經歷", exact: true })).toHaveCount(0)
  })
})
