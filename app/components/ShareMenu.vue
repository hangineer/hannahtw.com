<script setup lang="ts">
// 文章分享（004 FR-13、research R6、contracts §5）。
// 桌機：Reka UI DropdownMenu，「複製連結」「LinkedIn」「X」。
// 手機（觸控裝置且瀏覽器支援 navigator.share）：點「分享」直接開系統分享面板，不顯示選單。
import { shareLinks } from "../utils/blog"

const props = defineProps<{ url: string; title: string }>()

const { t } = useI18n()
const links = computed(() => shareLinks(props.url, props.title))
const status = ref("")
const native = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  native.value =
    typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches
})

async function copyLink() {
  try {
    await navigator.clipboard.writeText(props.url)
    status.value = t("blog.copied")
    clearTimeout(timer)
    timer = setTimeout(() => (status.value = ""), 2000)
  } catch {
    // 剪貼簿被拒絕時不顯示成功訊息
  }
}

async function nativeShare() {
  try {
    await navigator.share({ title: props.title, url: props.url })
  } catch {
    // 使用者取消分享，不顯示錯誤
  }
}

const trigger =
  "rounded border border-border px-3 py-1 text-small text-text-secondary hover:text-text"
const item =
  "block cursor-pointer rounded px-3 py-1.5 text-text no-underline outline-none data-[highlighted]:bg-accent-subtle"
</script>

<template>
  <div class="relative inline-block">
    <button v-if="native" type="button" :class="trigger" @click="nativeShare">
      {{ t("blog.share") }}
    </button>
    <DropdownMenuRoot v-else>
      <DropdownMenuTrigger :class="trigger">{{ t("blog.share") }}</DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent
          align="start"
          :side-offset="6"
          class="z-50 min-w-36 rounded border border-border bg-raised p-1 text-small"
        >
          <DropdownMenuItem :class="item" @select="copyLink">{{
            t("blog.copyLink")
          }}</DropdownMenuItem>
          <DropdownMenuItem as-child>
            <a :href="links.linkedin" target="_blank" rel="noopener" :class="item"
              >LinkedIn<span class="sr-only">{{ t("common.newTab") }}</span></a
            >
          </DropdownMenuItem>
          <DropdownMenuItem as-child>
            <a :href="links.x" target="_blank" rel="noopener" :class="item"
              >X<span class="sr-only">{{ t("common.newTab") }}</span></a
            >
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
    <p role="status" class="absolute top-full left-0 mt-1 text-caption whitespace-nowrap text-success">
      {{ status }}
    </p>
  </div>
</template>
