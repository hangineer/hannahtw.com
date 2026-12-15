<script setup lang="ts">
// 服務卡片區塊：6 張卡片，桌機一列 3 張、平板 2 欄、手機 1 欄。
// 首頁叫「提供的服務」，標題列右側有「聊聊合作 →」；
// 關於我叫「可以找我聊的事」，標題下方有一句副標，不放「聊聊合作」。卡片內容與點擊行為兩頁相同。
const props = withDefaults(
  defineProps<{
    source: "home" | "about"
    titleKey?: string
    subtitleKey?: string
    contactLink?: boolean
  }>(),
  { titleKey: "home.services.title", subtitleKey: undefined, contactLink: true },
)
const { t } = useI18n()
const { services } = useServices()
</script>

<template>
  <section aria-labelledby="services-title" class="mx-auto max-w-5xl px-4 py-12">
    <div class="flex items-baseline justify-between gap-4">
      <h2 id="services-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t(titleKey) }}
      </h2>
      <a v-if="contactLink" href="#contact" class="shrink-0 text-small">{{
        t("home.services.contact")
      }}</a>
    </div>
    <p v-if="subtitleKey" class="mt-2 text-text-secondary">{{ t(subtitleKey) }}</p>
    <ul class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <ServiceCard v-for="s in services" :key="s.id" :service="s" :source="props.source" />
    </ul>
  </section>
</template>
