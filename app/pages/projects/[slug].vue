<script setup lang="ts">
// 作品詳細頁（specs/005-projects/spec.md FR-5～FR-7、FR-9、FR-10；contracts §4、§5）。
// 這裡只查資料；畫面在 ProjectDetail，用 hydrate-never 渲染（靜態內容，不需要 Vue 接手，research R5、R10）。
// - 上一個／下一個依全部作品的順序（compareProjects）（AC5、AC6）。
import { ogImageUrl, tagsWithPosts } from "../../utils/blog"
import { neighbors } from "../../utils/project"

definePageMeta({
  contentSources: ["data/tags.yml", "content/{locale}/projects/", "content/{locale}/blog/"],
})

const route = useRoute()
const site = useSiteConfig()
const lang = useSiteLang().lang.value

const { data: project } = await useAsyncData(`project-${lang}-${route.params.slug}`, () =>
  queryCollection(lang === "en" ? "projects_en" : "projects_zh")
    .path(`/projects/${route.params.slug}`)
    .first(),
)
if (!project.value)
  throw createError({ statusCode: 404, statusMessage: "Project not found", fatal: true })
const p = project.value

const { projects } = await useProjectIndex()
const nav = computed(() => neighbors(projects.value, p.path))

// 技術標籤：目前語系有文章時連到文章列表（FR-9）
const { posts } = await useBlogIndex()
const linkedTags = computed(() => tagsWithPosts(posts.value))

useHead({ title: p.title })
useSeoMeta({ description: p.summary, ogImage: ogImageUrl(site.url, p.ogImage) })
</script>

<template>
  <div>
    <LazyProjectDetail hydrate-never :project="p" :nav="nav" :linked-tags="linkedTags" />
    <!-- 程式碼區塊「複製」成功時由 COPY_CODE_SCRIPT 寫入（app/utils/blog.ts） -->
    <p role="status" class="sr-only" data-copy-status />
  </div>
</template>
