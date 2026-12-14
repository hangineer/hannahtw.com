<script setup lang="ts">
// FR-6～10、FR-8a；contracts §3
const { t } = useI18n()
const { profile, pick } = useProfile()
const mailto = useMailto()
const { track } = useAnalytics()
const { reopen } = useConsent()
const { label, datetime } = useLastUpdated()

const year = new Date().getFullYear()
const social = computed(() => profile.social)
</script>

<template>
  <div class="border-t border-border">
    <section
      id="contact"
      class="mx-auto flex max-w-5xl flex-col gap-3 px-4 pt-10 pb-6"
      aria-labelledby="contact-heading"
    >
      <h2 id="contact-heading" class="text-body font-medium">{{ t("footer.invite") }}</h2>
      <!-- FR-9：手機第一行 Email，第二行其他連結；桌機同一行 -->
      <div class="flex flex-col gap-2 md:flex-row md:items-center md:gap-6">
        <a :href="mailto()" class="font-mono" @click="track('email_click', { source: 'footer' })">
          {{ profile.email }}
        </a>
        <div class="flex gap-4">
          <ExternalLink
            v-for="s in social"
            :key="s.type"
            :href="s.url"
            :aria-label="t(`footer.social.${s.type}`)"
          >
            {{ s.type === "linkedin" ? "LinkedIn" : "GitHub" }}
          </ExternalLink>
        </div>
      </div>
    </section>

    <div
      class="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-10 text-caption text-text-muted"
    >
      <span>{{ t("footer.copyright", { year, name: pick(profile.name) }) }}</span>
      <NuxtLinkLocale to="/privacy" class="text-text-muted">{{
        t("footer.privacy")
      }}</NuxtLinkLocale>
      <button type="button" class="cursor-pointer text-text-muted underline" @click="reopen()">
        {{ t("footer.cookieSettings") }}
      </button>
      <i18n-t v-if="label && datetime" keypath="footer.lastUpdated" tag="span" scope="global">
        <template #date>
          <time :datetime="datetime">{{ label }}</time>
        </template>
      </i18n-t>
    </div>
  </div>
</template>
