<template>
  <div>
    <section aria-labelledby="resume-title" class="mx-auto max-w-5xl px-4 pt-6 pb-4 md:pt-12">
      <h1 id="resume-title" class="text-h1 leading-heading font-bold tracking-heading text-text">
        {{ pick(profile.name) }}
      </h1>
      <p data-testid="resume-meta" class="mt-2 text-body-lg text-text-secondary">
        {{ pick(resume.title) }}<span aria-hidden="true"> · </span
        >{{ t("resume.years", resume.years) }}
      </p>
    </section>

    <section aria-labelledby="work-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="work-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("resume.work.title") }}
      </h2>
      <!-- 時間軸 -->
      <ol data-testid="work-list" class="mt-6">
        <li
          v-for="(w, i) in work"
          :key="i"
          data-testid="work-item"
          :data-current="w.end ? undefined : 'true'"
          class="group grid grid-cols-[1.75rem_minmax(0,1fr)] pb-8 last:pb-0 print:break-inside-avoid wide:grid-cols-[11rem_2rem_minmax(0,1fr)]"
        >
          <h3
            class="col-start-2 row-start-1 text-h3 leading-heading font-bold text-text wide:col-start-3"
          >
            {{ pick(w.role) }}<span aria-hidden="true"> · </span>{{ pick(w.company) }}
          </h3>
          <p
            class="col-start-2 row-start-2 font-mono text-small text-text-muted wide:col-start-1 wide:row-start-1 wide:pt-1 wide:pr-4 wide:text-right"
          >
            <time :datetime="w.start">{{ formatYearMonth(w.start, lang) }}</time>
            –
            <time v-if="w.end" :datetime="w.end">{{ formatYearMonth(w.end, lang) }}</time>
            <template v-else>{{ t("resume.present") }}</template>
          </p>
          <ul
            class="col-start-2 row-start-3 mt-2 list-disc space-y-1 pl-5 text-text-secondary wide:col-start-3 wide:row-start-2"
          >
            <li v-for="(h, j) in w.highlights" :key="j">{{ pick(h) }}</li>
          </ul>
          <span
            aria-hidden="true"
            class="relative col-start-1 row-span-3 row-start-1 wide:col-start-2 wide:row-span-2"
          >
            <!-- 直線 -->
            <span
              class="absolute top-2 -bottom-10 left-1.75 border-l-2 border-border group-last:hidden wide:left-3.75"
            />
            <!-- 圓點 -->
            <span
              class="absolute top-1.5 left-0 size-4 rounded-full bg-bg wide:left-2"
              :class="w.end ? 'border-2 border-border' : 'border-8 border-accent'"
            />
          </span>
        </li>
      </ol>
    </section>

    <!-- 內外部演講、寫作 -->
    <TalkList :items="talks" />
    <WritingList :items="writing" />

    <!-- 志工經歷 -->
    <section
      v-if="volunteer.length"
      aria-labelledby="volunteer-title"
      class="mx-auto max-w-5xl px-4 py-12"
    >
      <h2 id="volunteer-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("resume.volunteer.title") }}
      </h2>
      <ul
        data-testid="volunteer-list"
        class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary"
      >
        <li v-for="(v, i) in volunteer" :key="i" class="print:break-inside-avoid">
          {{ pick(v.name) }}<span aria-hidden="true"> · </span>{{ pick(v.role) }}{{ open
          }}{{ formatVolunteerYears(v.years, lang) }}{{ close }}
          <p v-if="v.note" class="mt-1">{{ pick(v.note) }}</p>
        </li>
      </ul>
    </section>

    <!-- 證照 -->
    <section
      v-if="certifications.length"
      aria-labelledby="certifications-title"
      class="mx-auto max-w-5xl px-4 py-12"
    >
      <h2 id="certifications-title" class="text-h2 leading-heading font-bold tracking-heading">
        {{ t("resume.certifications.title") }}
      </h2>
      <ul
        data-testid="certification-list"
        class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary"
      >
        <li v-for="(c, i) in certifications" :key="i" class="print:break-inside-avoid">
          {{ pick(c.name) }}<span aria-hidden="true"> · </span>{{ pick(c.issuer) }}{{ open
          }}<time :datetime="c.date" class="font-mono text-small text-text-muted">{{
            formatYearMonth(c.date, lang)
          }}</time
          >{{ close
          }}<template v-if="c.url"
            >{{ " "
            }}<ExternalLink :href="c.url" class="underline underline-offset-4"
              >{{ t("resume.certifications.verify")
              }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
            ></template
          >
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
// 規格見 specs/006-resume/spec.md
import resume from "#resume"

definePageMeta({ contentSources: ["data/resume.yml", "data/talks.yml"] })

const { t } = useI18n()
const { profile, pick } = useProfile()
const { lang } = useSiteLang()
const { items: talks } = useTalks()
const { items: writing } = useWriting()

const work = sortWork(resume.work)
const volunteer = sortVolunteer(resume.volunteer ?? [])
const certifications = sortCertifications(resume.certifications ?? [])

const open = computed(() => (lang.value === "en" ? " (" : "（"))
const close = computed(() => (lang.value === "en" ? ")" : "）"))

useHead({ title: () => t("resume.title") })
useSeoMeta({ description: () => t("resume.description") })
</script>
