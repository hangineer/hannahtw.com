<template>
  <div class="code-block relative my-6">
    <button
      type="button"
      data-copy-code
      :data-copied="t('blog.codeCopied')"
      class="absolute top-2 right-2 rounded border border-border bg-raised px-2 py-0.5 font-mono text-caption text-text-secondary hover:text-text"
    >
      {{ t("blog.copyCode") }}
    </button>
    <pre :class="$props.class" tabindex="0"><slot /></pre>
  </div>
</template>

<script setup lang="ts">
// 文章裡的程式碼區塊（specs/004-blog/contracts §4、research R5）：Shiki 高亮的 <pre> 加一個「複製」按鈕。
// 內文不 hydrate（hydrate-never），按鈕的點擊由 <head> 的 COPY_CODE_SCRIPT 用事件委派處理（data-copy-code）。
defineProps({
  code: { type: String, default: "" },
  language: { type: String, default: null },
  filename: { type: String, default: null },
  highlights: { type: Array as () => number[], default: () => [] },
  meta: { type: String, default: null },
  class: { type: String, default: null },
})

const { t } = useI18n()
</script>
