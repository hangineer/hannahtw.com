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

<script setup lang="ts">
// 服務卡片區塊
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
