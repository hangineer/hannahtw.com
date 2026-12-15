import { describe, expect, it } from "vitest"
import services from "#services"
import { serviceHref } from "../../app/utils/service"

// FR-10、FR-14；data-model.md Service.action、Service.title、Service.url
const EMAIL = "hanforwork896@gmail.com"
const byId = (id: string) => services.find((s) => s.id === id)!

describe("serviceHref", () => {
  it("中文 mailto 主旨用 title.zh 並經 URL 編碼", () => {
    expect(serviceHref(byId("speaking-hosting"), "zh", EMAIL)).toBe(
      `mailto:${EMAIL}?subject=%E8%AC%9B%E8%80%85%E8%88%87%E4%B8%BB%E6%8C%81`,
    )
  })

  it("英文 mailto 主旨用 title.en，& 會被編碼", () => {
    expect(serviceHref(byId("speaking-hosting"), "en", EMAIL)).toBe(
      `mailto:${EMAIL}?subject=Speaking%20%26%20Hosting`,
    )
  })

  it("action 為 url 時直接用 Service.url", () => {
    const career = byId("career-consulting")
    expect(serviceHref(career, "zh", EMAIL)).toBe(career.url)
  })
})
