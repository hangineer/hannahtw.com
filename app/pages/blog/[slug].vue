<script setup lang="ts">
// 文章頁（specs/004-blog/spec.md FR-5～FR-10、FR-13；contracts §4～§6）。
// - 外部文章、找不到的文章、正式建置中的草稿一律 404（research R1）。
// - 內文 hydrate-never：瀏覽器不下載 Markdown 渲染程式；程式碼的「複製」按鈕用事件委派處理（R5）。
// - 分享選單等使用者操作時才載入（hydrate-on-interaction）。
// - 分享圖：front matter 有 cover 就用 cover，否則用全站預設圖（FR-9，參考 Medium 的做法）。
import tagList from "#tags"
import { formatLastUpdated } from "../../utils/lastUpdated"
import { ogImageUrl, pickRelated } from "../../utils/blog"

definePageMeta({ contentSources: ["data/profile.yml", "data/tags.yml", "content/{locale}/blog/"] })

const { t } = useI18n()
const route = useRoute()
const localePath = useLocalePath()
const site = useSiteConfig()
const { profile, pick } = useProfile()
const lang = useSiteLang().lang.value

const { data: post } = await useAsyncData(`blog-post-${lang}-${route.params.slug}`, () =>
  queryCollection(lang === "en" ? "blog_en" : "blog_zh")
    .path(`/blog/${route.params.slug}`)
    .first(),
)
if (!post.value || post.value.external || (post.value.draft && !import.meta.dev))
  throw createError({ statusCode: 404, statusMessage: "Post not found", fatal: true })

const { posts } = await useBlogIndex()

const p = post.value
const day = String(p.date).slice(0, 10)
const dateLabel = formatLastUpdated(new Date(`${day}T12:00:00+08:00`), lang)
const url = `${site.url}${localePath(p.path)}`
const tagNames = p.tags.map((id) => {
  const tag = tagList.find((tg) => tg.id === id)
  return tag ? pick(tag.name) : id
})
const related = computed(() => pickRelated({ path: p.path, date: day, tags: p.tags }, posts.value))
// 目錄（FR-6）：H2、H3。桌機是側欄，手機收合在文章開頭；項目是一般的 #錨點連結（004-AC3）
type TocLink = { id: string; text: string; depth: number; children?: TocLink[] }
const toc = ((p.body?.toc?.links ?? []) as TocLink[])
  .flatMap((l) => [l, ...(l.children ?? [])])
  .filter((l) => l.depth <= 3)

const ogImage = ogImageUrl(site.url, p.cover)
useSeoMeta({ title: p.title, description: p.description, ogType: "article", ogImage })
useHead({
  script: [
    {
      type: "application/ld+json",
      innerHTML: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: p.title,
        description: p.description,
        datePublished: day,
        inLanguage: lang === "en" ? "en" : "zh-TW",
        url,
        mainEntityOfPage: url,
        image: ogImage,
        author: {
          "@type": "Person",
          name: pick(profile.name),
          url: `${site.url}${localePath("/about")}`,
        },
      }),
    },
  ],
})

// 程式碼區塊的「複製」：內文不 hydrate，所以在文章容器用事件委派處理
const body = ref<HTMLElement>()
const codeStatus = ref("")
onMounted(() => {
  body.value?.addEventListener("click", async (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>("[data-copy-code]")
    const pre = button?.parentElement?.querySelector("pre")
    if (!button || !pre) return
    try {
      await navigator.clipboard.writeText(pre.innerText.replace(/\n$/, ""))
      button.textContent = t("blog.codeCopied")
      codeStatus.value = t("blog.codeCopied")
      setTimeout(() => {
        button.textContent = t("blog.copyCode")
        codeStatus.value = ""
      }, 2000)
    } catch {
      // 剪貼簿被拒絕時不改按鈕文字
    }
  })
})
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-12 lg:grid lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-12">
    <article class="min-w-0">
      <header>
        <h1 class="text-h1 leading-heading font-bold tracking-heading">
          {{ p.title }}
          <span
            v-if="p.draft"
            data-testid="draft-badge"
            class="ml-2 rounded border border-border px-1.5 align-middle text-caption font-normal text-text-secondary"
            >{{ t("blog.draft") }}</span
          >
        </h1>
        <p class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-muted">
          <time :datetime="day">{{ dateLabel }}</time>
          <span aria-hidden="true">·</span>
          <span data-testid="reading-time">{{ t("blog.readingTime", { n: p.readingTime ?? 1 }) }}</span>
          <span v-for="name in tagNames" :key="name" class="font-mono text-accent">#{{ name }}</span>
        </p>
        <div class="mt-4">
          <LazyShareMenu hydrate-on-interaction :url="url" :title="p.title" />
        </div>
      </header>

      <details
        v-if="toc.length"
        data-testid="toc-mobile"
        class="mt-6 rounded border border-border bg-surface px-4 py-3 text-small lg:hidden"
      >
        <summary class="cursor-pointer font-medium text-text">{{ t("blog.toc") }}</summary>
        <ol class="mt-3 space-y-2">
          <li v-for="l in toc" :key="l.id" :class="l.depth === 3 ? 'pl-4' : ''">
            <a :href="`#${l.id}`" class="text-text-secondary hover:text-text">{{ l.text }}</a>
          </li>
        </ol>
      </details>

      <div ref="body" data-testid="post-body" class="post-body mt-8">
        <LazyContentRenderer hydrate-never :value="p" />
      </div>
      <p role="status" class="sr-only">{{ codeStatus }}</p>

      <!-- 作者卡（FR-8）：大頭照、姓名、一句介紹，連到關於我 -->
      <aside
        :aria-label="t('blog.author')"
        data-testid="author-card"
        class="mt-12 flex items-center gap-4 rounded-lg border border-border bg-surface p-4"
      >
        <picture class="shrink-0">
          <source :srcset="`${profile.avatar}.avif`" type="image/avif" />
          <img
            :src="`${profile.avatar}.webp`"
            :alt="pick(profile.name)"
            width="64"
            height="64"
            loading="lazy"
            class="size-16 rounded-full bg-raised"
          />
        </picture>
        <div>
          <NuxtLinkLocale to="/about" class="font-medium text-text">{{
            pick(profile.name)
          }}</NuxtLinkLocale>
          <p class="mt-1 text-small text-text-secondary">{{ pick(profile.intro) }}</p>
        </div>
      </aside>

      <section
        v-if="related.length"
        aria-labelledby="related-title"
        data-testid="related"
        class="mt-12"
      >
        <h2 id="related-title" class="text-h2 leading-heading font-bold">{{ t("blog.related") }}</h2>
        <ul class="mt-2">
          <PostListItem v-for="r in related" :key="r.path" :post="r" :heading-level="3" />
        </ul>
      </section>
    </article>

    <div class="hidden lg:block">
      <aside
        v-if="toc.length"
        :aria-label="t('blog.toc')"
        data-testid="toc"
        class="sticky top-24 text-small"
      >
        <p class="mb-3 font-medium text-text">{{ t("blog.toc") }}</p>
        <ol class="space-y-2 border-l border-border">
          <li v-for="l in toc" :key="l.id" :class="l.depth === 3 ? 'pl-6' : 'pl-3'">
            <a :href="`#${l.id}`" class="text-text-secondary hover:text-text">{{ l.text }}</a>
          </li>
        </ol>
      </aside>
    </div>
  </div>
</template>
