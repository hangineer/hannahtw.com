<template>
  <nav :aria-label="t('blog.tagsLabel')" data-testid="tag-bar" class="mt-6">
    <ul class="flex flex-wrap gap-2">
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
  <section aria-labelledby="post-list-title" class="mt-6">
    <h2 id="post-list-title" class="sr-only">{{ t("blog.listTitle") }}</h2>
    <ul v-if="items.length" data-testid="post-list">
      <PostListItem
        v-for="post in items"
        :key="post.path"
        :post="post"
        description
        :heading-level="3"
      />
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
import { filterByTag, paginate } from "../utils/blog"

const props = defineProps<{ page: number }>()

const { t } = useI18n()
const { pick } = useSiteLang()
const route = useRoute()
const { posts } = await useBlogIndex()

const mounted = ref(false)
const tag = computed(() => {
  const q = route.query.tag
  return mounted.value && props.page === 1 && typeof q === "string" && q ? q : undefined
})
const paged = computed(() => paginate(posts.value, props.page))
const items = computed(() => (tag.value ? filterByTag(posts.value, tag.value) : paged.value.items))
const emptyText = computed(() => (tag.value ? t("blog.noMatch") : t("blog.empty")))

const tagBase = "inline-block rounded border px-2.5 py-1 font-mono text-caption"
const tagClass = (on: boolean) =>
  on
    ? `${tagBase} border-accent bg-accent-subtle text-text`
    : `${tagBase} border-border text-text-secondary hover:text-text`

// 分頁：只有 1 頁時不輸出；第 2 頁的上一頁連到 /blog
const pagePath = (n: number) => (n <= 1 ? "/blog" : `/blog/page/${n}`)
const pageLink = "rounded border border-border px-3 py-1.5 text-text hover:border-accent"

onMounted(async () => {
  mounted.value = true
  await nextTick()
  document.documentElement.removeAttribute("data-blog-filter")
})
</script>
