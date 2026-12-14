import { describe, expect, it } from "vitest"
import profile from "#profile"
import { buildMailto } from "../../app/utils/mailto"
import { useMailto } from "../../app/composables/useMailto"

describe("mailto", () => {
  it("收件人為 data/profile.yml 的 Profile.email", () => {
    expect(useMailto()()).toBe(`mailto:${profile.email}`)
    expect(profile.email).toBe("hanforwork896@gmail.com")
  })

  it("沒有主旨時不帶 ?subject", () => {
    expect(buildMailto("a@example.com")).toBe("mailto:a@example.com")
  })

  it("中文主旨經 URL 編碼", () => {
    expect(buildMailto("a@example.com", "講者與主持")).toBe(
      "mailto:a@example.com?subject=%E8%AC%9B%E8%80%85%E8%88%87%E4%B8%BB%E6%8C%81",
    )
  })
})
