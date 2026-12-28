import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { validateProfile } from "../../modules/profile-schema"

// specs/002-home/data-model.md：Profile.intro、Profile.bio、Profile.avatar
const L = (zh: string, en: string) => ({ zh, en })
const base = {
  name: L("Hannah Wang", "Hannah Wang"),
  email: "a@example.com",
  social: [
    { type: "linkedin", url: "https://linkedin.com/in/x" },
    { type: "github", url: "https://github.com/x" },
  ],
  intro: L("嗨，我是 Hannah。", "Hi, I'm Hannah."),
  bio: L("前端工程師。", "Frontend engineer."),
  avatar: "/images/avatar",
}

function publicDirWithAvatar(files: string[]) {
  const dir = mkdtempSync(join(tmpdir(), "profile-"))
  mkdirSync(join(dir, "images"))
  for (const f of files) writeFileSync(join(dir, "images", f), "")
  return dir
}

describe("validateProfile（002 擴充）", () => {
  const publicDir = publicDirWithAvatar(["avatar.avif", "avatar.webp"])

  it("合法資料通過", () => {
    expect(validateProfile(base, { publicDir })).toEqual([])
  })

  it("Profile.bio 必填，需要 zh 與 en", () => {
    expect(validateProfile({ ...base, bio: { zh: "a" } }, { publicDir })).toContain(
      "bio.en：缺少英文",
    )
    // 007 FR-4b：分別指出缺哪一邊
    const errors = validateProfile({ ...base, bio: undefined }, { publicDir })
    expect(errors).toContain("bio.zh：缺少中文")
    expect(errors).toContain("bio.en：缺少英文")
  })

  it("Profile.intro：中文 ≤ 30 字、英文 ≤ 80 字元", () => {
    expect(validateProfile({ ...base, intro: L("字".repeat(31), "a") }, { publicDir })).toContain(
      "intro.zh：最多 30 字（目前 31）",
    )
    expect(validateProfile({ ...base, intro: L("字", "a".repeat(81)) }, { publicDir })).toContain(
      "intro.en：最多 80 字元（目前 81）",
    )
  })

  it("Profile.bio：中文 ≤ 60 字、英文 ≤ 200 字元", () => {
    expect(validateProfile({ ...base, bio: L("字".repeat(61), "a") }, { publicDir })).toContain(
      "bio.zh：最多 60 字（目前 61）",
    )
    expect(validateProfile({ ...base, bio: L("字", "a".repeat(201)) }, { publicDir })).toContain(
      "bio.en：最多 200 字元（目前 201）",
    )
  })

  it("Profile.avatar 不含副檔名", () => {
    expect(validateProfile({ ...base, avatar: "/images/avatar.webp" }, { publicDir })).toContain(
      "avatar：不要寫副檔名（例如 /images/avatar）",
    )
  })

  it("Profile.avatar 的 .avif 與 .webp 都要存在", () => {
    const onlyWebp = publicDirWithAvatar(["avatar.webp"])
    expect(validateProfile(base, { publicDir: onlyWebp })).toContain(
      "avatar：找不到 public/images/avatar.avif",
    )
  })
})
