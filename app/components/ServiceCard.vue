<template>
  <li class="flex">
    <component
      :is="isUrl ? ExternalLink : 'a'"
      :href="href"
      :data-service-id="service.id"
      class="ph-sensitive card flex w-full flex-col gap-2 rounded-lg border border-border bg-surface p-5 text-text no-underline"
      @click="onClick"
    >
      <svg aria-hidden="true" width="28" height="28" class="text-accent">
        <use :href="`/icons/services.svg#${service.icon}`" />
      </svg>
      <h3 class="text-h3 leading-heading font-medium">
        {{ pick(service.title) }}
      </h3>
      <p class="text-small text-text-secondary">{{ pick(service.description) }}</p>
      <span v-if="isUrl" class="sr-only">{{ t("common.newTab") }}</span>
    </component>
  </li>
</template>

<script setup lang="ts">
// 一張服務卡片。整張卡片就是一個連結：
// - 一般卡片：開啟寫信視窗，主旨是目前語系的卡片名稱（英文版用英文名稱）
// - 職涯諮詢：在新分頁開 Google 表單
// 點擊時送出分析事件，記錄是哪張卡片。首頁與關於我頁共用（source 區分是哪一頁）。
// class="ph-sensitive"：PostHog 自動擷取點擊時不記錄連結網址與文字（寫信卡片的網址含 Email；008 contracts §5）
import profile from "#profile"
import type { Service } from "../../modules/site-data"
import { serviceHref } from "../utils/service"

const props = defineProps<{ service: Service; source: "home" | "about" }>()

const { t } = useI18n()
const { lang, pick } = useSiteLang()
const { track } = useAnalytics()
const ExternalLink = resolveComponent("ExternalLink")

const href = computed(() => serviceHref(props.service, lang.value, profile.email))
const isUrl = computed(() => props.service.action === "url")

function onClick() {
  if (isUrl.value) track("career_form_click", { source: props.source })
  else track("email_click", { source: "service_card", topic: props.service.id })
}
</script>

<style scoped>
.card:hover {
  border-color: var(--color-accent);
  background-color: var(--color-raised);
}
</style>
