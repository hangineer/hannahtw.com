<script setup lang="ts">
// 「提供的服務」區塊：6 張卡片，桌機一列 3 張、平板 2 欄、手機 1 欄
const props = defineProps<{ source: "home" | "about" }>()
const { t } = useI18n()
const { services } = useServices()
</script>

<template>
  <section aria-labelledby="services-title" class="mx-auto max-w-5xl px-4 py-12">
    <div class="flex items-baseline justify-between gap-4">
      <h2 id="services-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("home.services.title") }}
      </h2>
      <a href="#contact" class="shrink-0 text-small">{{ t("home.services.contact") }}</a>
    </div>
    <ul class="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      <ServiceCard v-for="s in services" :key="s.id" :service="s" :source="props.source" />
    </ul>
  </section>
</template>
