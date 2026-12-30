<template>
  <div class="mt-6 flex flex-wrap items-start justify-between gap-4">
    <nav :aria-label="t('blog.tagsLabel')" data-testid="tag-bar">
      <ul class="flex flex-wrap gap-x-6 gap-y-2">
        <li>
          <NuxtLinkLocale to="/blog" :aria-current="tag ? undefined : 'true'" :class="tagClass(!tag)">{{
            t("blog.allTags")
          }}</NuxtLinkLocale>
        </li>
        <li v-for="item in tagList" :key="item.id">
          <NuxtLinkLocale
            :to="{ path: '/blog', query: { tag: item.id } }"
            :aria-current="tag === item.id ? 'true' : undefined"
            :class="tagClass(tag === item.id)"
            >{{ pick(item.name) }}</NuxtLinkLocale
          >
        </li>
      </ul>
    </nav>
    <div role="group" :aria-label="t('blog.viewLabel')" data-testid="view-toggle" class="flex gap-1">
      <button
        v-for="option in VIEWS"
        :key="option"
        type="button"
        :aria-pressed="view === option"
        :aria-label="t(option === 'card' ? 'blog.viewCard' : 'blog.viewList')"
        :class="[
          'group relative rounded border p-1.5',
          view === option
            ? 'border-accent bg-accent-subtle text-text'
            : 'border-border text-text-secondary hover:text-text',
        ]"
        @click="view = option"
      >
        <IconGrid v-if="option === 'card'" aria-hidden="true" class="block size-4.5" />
        <IconList v-else aria-hidden="true" class="block size-4.5" />
        <!-- 提示：滑鼠移上或鍵盤聚焦時顯示；名稱已在 aria-label，所以 aria-hidden 避免念兩次 -->
        <span
          aria-hidden="true"
          class="pointer-events-none absolute top-full right-0 z-10 mt-2 hidden rounded border border-border bg-raised px-2 py-1 text-caption whitespace-nowrap text-text group-hover:block group-focus-visible:block"
          >{{ t(option === "card" ? "blog.viewCard" : "blog.viewList") }}</span
        >
      </button>
    </div>
  </div>
  <section aria-labelledby="post-list-title" class="mt-6">
    <h2 id="post-list-title" class="sr-only">{{ t("blog.listTitle") }}</h2>
    <ul v-if="items.length && view === 'list'" data-testid="post-list" class="max-w-3xl">
      <PostListItem
        v-for="post in items"
        :key="post.path"
        :post="post"
        description
        :heading-level="3"
      />
    </ul>
    <ul v-else-if="items.length" data-testid="post-list" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <li
        v-for="post in items"
        :key="post.path"
        data-testid="post-item"
        class="relative flex flex-col overflow-hidden rounded-lg border border-border bg-surface hover:border-accent"
      >
        <img
          :src="post.cover ?? '/og-default.png'"
          alt=""
          width="1200"
          height="630"
          loading="lazy"
          class="aspect-1200/630 w-full object-cover"
        />
        <div class="flex flex-1 flex-col gap-3 p-6">
          <p class="flex items-center gap-2 text-caption text-text-muted">
            <time :datetime="post.date.slice(0, 10)">{{ dateLabel(post.date) }}</time>
            <template v-if="!post.external && post.readingTime">
              <span aria-hidden="true">·</span>
              <span>{{ t("blog.readingTime", { n: post.readingTime }) }}</span>
            </template>
          </p>
          <h3 class="text-h3 leading-heading font-medium">
            <ExternalLink
              v-if="post.external"
              :href="post.external"
              class="text-text after:absolute after:inset-0"
            >
              {{ post.title }}<span class="sr-only">{{ t("common.newTab") }}</span>
            </ExternalLink>
            <NuxtLinkLocale v-else :to="post.path" class="text-text after:absolute after:inset-0">{{
              post.title
            }}</NuxtLinkLocale>
            <span
              v-if="post.draft"
              data-testid="draft-badge"
              class="ml-2 rounded border border-border px-1.5 align-middle text-caption font-normal text-text-secondary"
              >{{ t("blog.draft") }}</span
            >
          </h3>
          <p v-if="post.description" class="line-clamp-3 text-text-secondary">{{ post.description }}</p>
          <p class="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-muted">
            <span
              v-if="post.external"
              class="rounded border border-border px-1.5 font-mono text-text-secondary"
              >{{ t("post.external") }}</span
            >
            <span v-for="id in post.tags" :key="id" class="font-mono text-accent">#{{ tagName(id) }}</span>
          </p>
        </div>
      </li>
    </ul>
    <p v-else data-testid="post-empty" class="py-8 text-text-secondary">{{ emptyText }}</p>
  </section>
  <nav
    v-if="!tag && items.length && paged.totalPages > 1"
    :aria-label="t('blog.pagination')"
    data-testid="pagination"
    class="mt-8 flex items-center justify-between gap-4"
  >
    <NuxtLinkLocale v-if="page > 1" :to="pagePath(page - 1)" rel="prev" :class="pageLink">{{
      t("blog.prev")
    }}</NuxtLinkLocale>
    <span v-else />
    <span class="text-caption text-text-muted">{{
      t("blog.pageOf", { page, total: paged.totalPages })
    }}</span>
    <NuxtLinkLocale v-if="page < paged.totalPages" :to="pagePath(page + 1)" rel="next" :class="pageLink">{{
      t("blog.next")
    }}</NuxtLinkLocale>
    <span v-else />
  </nav>
</template>

<script setup lang="ts">
// 文章列表：標籤列、列表、分頁
import tagList from "#tags"
import IconGrid from "~icons/material-symbols/grid-view-outline"
import IconList from "~icons/material-symbols/view-list-outline"
import { filterByTag, paginate } from "../utils/blog"
import { formatLastUpdated } from "../utils/lastUpdated"

const props = defineProps<{ page: number }>()

const { t } = useI18n()
const { lang, pick } = useSiteLang()
const route = useRoute()
const { posts } = await useBlogIndex()

const VIEWS = ["card", "list"] as const
const view = useState<(typeof VIEWS)[number]>("blogView", () => "card")

const mounted = ref(false)
const tag = computed(() => {
  const q = route.query.tag
  return mounted.value && props.page === 1 && typeof q === "string" && q ? q : undefined
})
const paged = computed(() => paginate(posts.value, props.page))
const items = computed(() => (tag.value ? filterByTag(posts.value, tag.value) : paged.value.items))
const emptyText = computed(() => (tag.value ? t("blog.noMatch") : t("blog.empty")))

const tagBase = "inline-block py-1 text-small underline-offset-8"
const tagClass = (on: boolean) =>
  on
    ? `${tagBase} text-text underline decoration-accent decoration-2`
    : `${tagBase} text-text-secondary hover:text-text`

const dateLabel = (date: string) =>
  formatLastUpdated(new Date(`${date.slice(0, 10)}T12:00:00+08:00`), lang.value)

const tagName = (id: string) => {
  const tag = tagList.find((tg) => tg.id === id)
  return tag ? pick(tag.name) : id
}

// 分頁：只有 1 頁時不輸出；第 2 頁的上一頁連到 /blog
const pagePath = (n: number) => (n <= 1 ? "/blog" : `/blog/page/${n}`)
const pageLink = "rounded border border-border px-3 py-1.5 text-text hover:border-accent"

onMounted(async () => {
  mounted.value = true
  await nextTick()
  document.documentElement.removeAttribute("data-blog-filter")
})
</script>
