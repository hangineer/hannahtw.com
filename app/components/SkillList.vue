<script setup lang="ts">
// 關於我的「技術專長」（contracts §5）：每項是「粗體類別：技術清單」，依 data/skills.yml 的順序。
// 中文用「：」與「、」，英文用「: 」與「, 」。
const { t } = useI18n()
const { skills, text, lang } = useSkills()
const colon = computed(() => (lang.value === "en" ? ": " : "："))
const sep = computed(() => (lang.value === "en" ? ", " : "、"))
</script>

<template>
  <section aria-labelledby="skills-title" class="mx-auto max-w-5xl px-4 py-12">
    <h2 id="skills-title" class="text-h2 leading-heading font-bold tracking-heading">
      {{ t("about.skills.title") }}
    </h2>
    <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
      <li v-for="(s, i) in skills" :key="i">
        <strong class="font-bold text-text">{{ text(s.label) }}</strong>{{ colon
        }}{{ s.items.map(text).join(sep) }}
      </li>
    </ul>
  </section>
</template>
