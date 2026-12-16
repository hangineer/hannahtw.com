<script setup lang="ts">
// 文章列表（/blog 與 /blog/page/<n> 共用，specs/004-blog/contracts §2、research R2、R3）：標籤列、列表、分頁。
// - 資料：useBlogIndex() 的全部文章摘要，切頁、篩選都在這裡用純函式處理。
// - 標籤篩選只在第 1 頁生效。預先產生的 HTML 不知道網址的 ?tag=，所以等 Vue 接手（onMounted）後才篩選，
//   避免 hydration 不一致；篩選前列表由 <head> 的 script 先隱藏（data-blog-filter），篩選完再移除。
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

// 標籤列：「全部」+ data/tags.yml 的全部標籤（依檔案順序），連結一律指向第 1 頁；選中的加 aria-current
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
