<template>
  <article class="mx-auto max-w-3xl px-4 py-12">
    <h1 class="text-h1 leading-heading font-bold tracking-heading">{{ doc.title }}</h1>
    <LazyContentRenderer hydrate-never :value="doc" class="post-body mt-8" />
    <p class="mt-12 text-small text-text-muted">
      <i18n-t keypath="privacy.updatedAt" tag="span" scope="global">
        <template #date>
          <time :datetime="datetime">{{ label }}</time>
        </template>
      </i18n-t>
    </p>
  </article>
</template>

<script setup lang="ts">
import { formatLastUpdated, isoDay } from "../utils/lastUpdated"

definePageMeta({ contentSources: ["content/{locale}/privacy.md"] })

const lang = useSiteLang().lang.value
const { data } = await useAsyncData(`privacy-${lang}`, () =>
  queryCollection(lang === "en" ? "privacy_en" : "privacy_zh").first(),
)
if (!data.value) throw createError({ statusCode: 404, statusMessage: "privacy.md not found" })
const doc = data.value

const updated = new Date(doc.updatedAt)
const datetime = isoDay(updated)
const label = formatLastUpdated(updated, lang)

useHead({ title: doc.title })
</script>
