// 建置時驗證 data/profile.yml，並以 #profile 提供給 app 使用。
// 規則見 specs/001-site-shell/data-model.md「Profile」「SocialLink」。
// 首頁另外檢查：介紹文字的字數（手機第一個畫面要放得下）、大頭照的 .avif 和 .webp 兩個檔案都存在。
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { addTemplate, addTypeTemplate, defineNuxtModule } from "@nuxt/kit"
import { parse } from "yaml"

export type Localized = { zh: string; en: string }
export type SocialType = "linkedin" | "github"
export type SocialLink = { type: SocialType; url: string }
export type Profile = {
  name: Localized
  email: string
  social: SocialLink[]
  intro: Localized
  bio: Localized
  /** public/ 底下的路徑，不含副檔名；頁面輸出 .avif 與 .webp */
  avatar: string
}

const SOCIAL_TYPES: SocialType[] = ["linkedin", "github"]
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isLocalized(v: unknown): v is Localized {
  const o = v as Localized
  return !!o && typeof o.zh === "string" && o.zh !== "" && typeof o.en === "string" && o.en !== ""
}

const len = (s: string) => [...s].length

export function missingLangErrors(field: string, v: unknown): string[] {
  const o = (v && typeof v === "object" ? v : {}) as Partial<Record<"zh" | "en", unknown>>
  const has = (x: unknown) => typeof x === "string" && x !== ""
  return [
    ...(has(o.zh) ? [] : [`${field}.zh：缺少中文`]),
    ...(has(o.en) ? [] : [`${field}.en：缺少英文`]),
  ]
}

function checkLength(errors: string[], field: string, v: Localized, zh: number, en: number) {
  if (len(v.zh) > zh) errors.push(`${field}.zh：最多 ${zh} 字（目前 ${len(v.zh)}）`)
  if (len(v.en) > en) errors.push(`${field}.en：最多 ${en} 字元（目前 ${len(v.en)}）`)
}

/**
 * 回傳錯誤訊息清單；空陣列代表通過。
 * 有 publicDir 時另外檢查大頭照的 .avif、.webp 檔案存在。
 */
export function validateProfile(data: unknown, options: { publicDir?: string } = {}): string[] {
  const errors: string[] = []
  const p = (data ?? {}) as Partial<Profile>

  errors.push(...missingLangErrors("name", p.name))
  if (typeof p.email !== "string" || !EMAIL.test(p.email)) errors.push("email：不是合法的 Email")
  if (!isLocalized(p.intro)) errors.push(...missingLangErrors("intro", p.intro))
  else checkLength(errors, "intro", p.intro, 30, 80)
  if (!isLocalized(p.bio)) errors.push(...missingLangErrors("bio", p.bio))
  else checkLength(errors, "bio", p.bio, 60, 200)

  if (typeof p.avatar !== "string" || p.avatar === "") {
    errors.push("avatar：必填")
  } else if (/\.[a-z0-9]+$/i.test(p.avatar)) {
    errors.push("avatar：不要寫副檔名（例如 /images/avatar）")
  } else if (options.publicDir) {
    for (const ext of ["avif", "webp"]) {
      const rel = `${p.avatar.replace(/^\//, "")}.${ext}`
      if (!existsSync(resolve(options.publicDir, rel))) errors.push(`avatar：找不到 public/${rel}`)
    }
  }

  if (!Array.isArray(p.social)) {
    errors.push("social：必須是清單")
  } else {
    p.social.forEach((s, i) => {
      if (!SOCIAL_TYPES.includes(s?.type))
        errors.push(`social[${i}].type：只能是 ${SOCIAL_TYPES.join("、")}`)
      if (typeof s?.url !== "string" || !s.url.startsWith("https://")) {
        errors.push(`social[${i}].url：必須以 https:// 開頭`)
      }
    })
    for (const type of SOCIAL_TYPES) {
      if (!p.social.some((s) => s?.type === type)) errors.push(`social：缺少 ${type}`)
    }
  }
  return errors
}

export default defineNuxtModule({
  meta: { name: "profile-schema" },
  setup(_options, nuxt) {
    const file = resolve(nuxt.options.rootDir, "data/profile.yml")
    const data = parse(readFileSync(file, "utf8"))
    const errors = validateProfile(data, { publicDir: resolve(nuxt.options.rootDir, "public") })
    if (errors.length) {
      throw new Error(`data/profile.yml 格式錯誤：\n- ${errors.join("\n- ")}`)
    }

    const template = addTemplate({
      filename: "profile.mjs",
      getContents: () => `export default ${JSON.stringify(data)}\n`,
    })
    nuxt.options.alias["#profile"] = template.dst
    addTypeTemplate(
      {
        filename: "types/profile.d.ts",
        getContents: () =>
          `declare module '#profile' {\n  const profile: import(${JSON.stringify(resolve(nuxt.options.rootDir, "modules/profile-schema"))}).Profile\n  export default profile\n}\n`,
      },
      { nuxt: true, nitro: true, node: true },
    )
    nuxt.options.watch.push(file)
  },
})
