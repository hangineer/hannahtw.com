<template>
  <div v-if="about">
    <section aria-labelledby="about-intro-title" class="mx-auto max-w-5xl px-4 pt-6 pb-12 md:pt-12">
      <div class="flex flex-col gap-5 md:flex-row md:items-center md:gap-8">
        <img
          :src="`${profile.avatar}.webp`"
          :alt="t('home.avatarAlt', { name: pick(profile.name) })"
          width="128"
          height="128"
          fetchpriority="high"
          class="size-32 shrink-0 rounded-full bg-surface object-cover lg:size-40"
        />

        <div>
          <h1
            id="about-intro-title"
            class="text-h1 leading-heading font-bold tracking-heading text-text"
          >
            {{ pick(profile.name) }}
          </h1>
          <p data-testid="about-headline" class="mt-2 text-body-lg text-text-secondary">
            {{ about.headline }}
          </p>
          <ul data-testid="about-links" class="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            <li v-for="s in social" :key="s.type">
              <ExternalLink :href="s.url"
                >{{ SOCIAL_LABEL[s.type]
                }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
              >
            </li>
            <li>
              <a
                class="ph-sensitive"
                :href="buildMailto(profile.email)"
                @click="track('email_click', { source: 'about' })"
                >{{ t("about.intro.email") }}</a
              >
            </li>
          </ul>
        </div>
      </div>

      <hr class="mt-10 border-border" />

      <LazyContentRenderer
        hydrate-never
        :value="about"
        data-testid="about-story"
        class="story mt-10 max-w-2xl text-body-lg text-text-secondary"
      />
    </section>

    <!-- 工作經歷：時間軸（FR-2、FR-2a、contracts §3） -->
    <section id="experience" aria-labelledby="work-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="work-title" class="text-h3 leading-heading font-bold tracking-heading">
        <a href="#experience">{{ t("about.work.title") }}</a>
      </h2>
      <ol data-testid="work-list" class="mt-6">
        <li
          v-for="(w, i) in work"
          :key="i"
          data-testid="work-item"
          :data-current="w.end ? undefined : 'true'"
          class="group grid grid-cols-[1.75rem_minmax(0,1fr)] pb-8 last:pb-0 md:grid-cols-[11rem_2rem_minmax(0,1fr)]"
        >
          <h3
            class="col-start-2 row-start-1 text-body-lg leading-heading font-bold text-text md:col-start-3"
          >
            <ExternalLink v-if="w.url" :href="w.url" class="underline underline-offset-4"
              >{{ pick(w.company)
              }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
            ><template v-else>{{ pick(w.company) }}</template
            ><span aria-hidden="true"> · </span>{{ pick(w.role) }}
          </h3>
          <p
            class="col-start-2 row-start-2 font-mono text-small text-text-muted md:col-start-1 md:row-start-1 md:pt-1 md:pr-4 md:text-right"
          >
            <time :datetime="w.start">{{ formatYearMonth(w.start, lang) }}</time>
            –
            <time v-if="w.end" :datetime="w.end">{{ formatYearMonth(w.end, lang) }}</time>
            <template v-else>{{ t("about.work.present") }}</template>
          </p>
          <ul
            class="col-start-2 row-start-3 mt-2 list-disc space-y-1 pl-5 text-text-secondary md:col-start-3 md:row-start-2"
          >
            <li v-for="(h, j) in w.highlights" :key="j">{{ pick(h) }}</li>
          </ul>
          <span
            aria-hidden="true"
            class="relative col-start-1 row-span-3 row-start-1 md:col-start-2 md:row-span-2"
          >
            <!-- 直線：最後一筆不畫 -->
            <span
              data-timeline-line
              class="absolute top-2 -bottom-10 left-1.75 border-l-2 border-border group-last:hidden md:left-3.75"
            />
            <!-- 圓點 -->
            <span
              class="absolute top-1.5 left-0 size-4 rounded-full bg-bg md:left-2"
              :class="w.end ? 'border-2 border-border' : 'border-8 border-accent'"
            />
          </span>
        </li>
      </ol>
    </section>

    <section id="skills" aria-labelledby="skills-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="skills-title" class="text-h3 leading-heading font-bold tracking-heading">
        <a href="#skills">{{ t("about.skills.title") }}</a>
      </h2>
      <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
        <li v-for="(s, i) in skills" :key="i">
          <strong class="font-bold text-text">{{ text(s.label) }}</strong>{{ colon
          }}{{ s.items.map(text).join(sep) }}
        </li>
      </ul>
    </section>

    <LazyFeaturedProjects hydrate-never :projects="projects" :linked-tags="linkedTags" />
    <section id="talks" aria-labelledby="talks-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="talks-title" class="text-h3 leading-heading font-bold tracking-heading">
        <a href="#talks">{{ t("about.talks.title") }}</a>
      </h2>
      <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
        <li v-for="(talk, i) in talks" :key="i">
          <time :datetime="talk.date" class="font-mono text-small text-text-muted">{{
            talkDate(talk.date)
          }}</time>
          {{ pick(talk.event) }}{{ colon }}{{ pick(talk.title)
          }}<template v-if="talk.links?.length"
            >{{ open
            }}<template v-for="(link, j) in talk.links" :key="j"
              ><template v-if="j > 0">{{ sep }}</template
              ><ExternalLink :href="link.url" class="underline underline-offset-4"
                >{{ pick(link.label)
                }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
              ></template
            >{{ close }}</template
          >
        </li>
      </ul>
    </section>

    <section id="writing" aria-labelledby="writing-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="writing-title" class="text-h3 leading-heading font-bold tracking-heading">
        <a href="#writing">{{ t("about.writing.title") }}</a>
      </h2>
      <ul class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary">
        <li v-for="(w, i) in writing" :key="i">
          <ExternalLink :href="w.url" class="underline underline-offset-4"
            >{{ pick(w.title) }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
          ><template v-if="w.note">{{ comma }}{{ pick(w.note) }}</template>
        </li>
      </ul>
    </section>

    <!-- 社群與證照：標題固定，志工、證照各自有資料才輸出小標與清單（FR-7b、contracts §6a） -->
    <section id="community" aria-labelledby="community-title" class="mx-auto max-w-5xl px-4 py-12">
      <h2 id="community-title" class="text-h3 leading-heading font-bold tracking-heading">
        <a href="#community">{{ t("about.community.title") }}</a>
      </h2>

      <template v-if="volunteer.length">
        <h3 class="mt-6 text-body-lg leading-heading font-bold text-text">
          {{ t("about.community.volunteer") }}
        </h3>
        <ul
          data-testid="volunteer-list"
          class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary"
        >
          <li v-for="(v, i) in volunteer" :key="i">
            <strong class="font-bold text-text"
              >{{ pick(v.name) }}<span aria-hidden="true"> · </span>{{ pick(v.role) }}</strong
            >{{ open }}{{ formatVolunteerYears(v.years, lang) }}{{ close }}
            <ul v-if="v.highlights" class="mt-1 list-[circle] space-y-1 pl-5">
              <li v-for="(h, j) in v.highlights" :key="j">{{ pick(h) }}</li>
            </ul>
          </li>
        </ul>
      </template>

      <template v-if="certifications.length">
        <h3 class="mt-8 text-body-lg leading-heading font-bold text-text">
          {{ t("about.community.certifications") }}
        </h3>
        <ul
          data-testid="certification-list"
          class="mt-4 max-w-3xl list-disc space-y-2 pl-5 text-text-secondary"
        >
          <li v-for="(c, i) in certifications" :key="i">
            <strong class="font-bold text-text"
              >{{ pick(c.name) }}<span aria-hidden="true"> · </span>{{ pick(c.issuer) }}</strong
            >{{ open
            }}<time :datetime="c.date" class="font-mono text-small text-text-muted">{{
              formatYearMonth(c.date, lang)
            }}</time
            >{{ close
            }}<template v-if="c.url"
              >{{ " "
              }}<ExternalLink :href="c.url" class="underline underline-offset-4"
                >{{ t("about.community.verify")
                }}<span class="sr-only">{{ t("common.newTab") }}</span></ExternalLink
              ></template
            >
          </li>
        </ul>
      </template>
    </section>
    <LazyServicesSection
      anchor="services"
      hydrate-on-visible
      source="about"
      title-key="about.services.title"
      subtitle-key="about.services.subtitle"
      :contact-link="false"
    />
  </div>
</template>

<script setup lang="ts">
// 規格見 specs/003-about/spec.md
import resume from "#resume"

definePageMeta({
  contentSources: [
    "content/{locale}/about.md",
    "content/{locale}/projects/",
    "data/profile.yml",
    "data/skills.yml",
    "data/resume.yml",
    "data/talks.yml",
    "data/services.yml",
  ],
})

const { t } = useI18n()
const lang = useSiteLang().lang.value
const { data: about } = await useAsyncData(`about-${lang}`, () =>
  queryCollection(lang === "en" ? "about_en" : "about_zh").first(),
)
if (!about.value) throw createError({ statusCode: 404, statusMessage: "about.md not found" })

useHead({ title: () => about.value?.title })

const { profile, pick } = useProfile()
const { track } = useAnalytics()
const social = computed(() =>
  (["github", "linkedin"] as const)
    .map((type) => profile.social.find((s) => s.type === type))
    .filter((s) => s !== undefined),
)
const SOCIAL_LABEL = { github: "GitHub", linkedin: "LinkedIn" } as const

const { skills, text } = useSkills()
const colon = lang === "en" ? ": " : "："
const sep = lang === "en" ? ", " : "、"

const work = sortWork(resume.work)
const volunteer = sortVolunteer(resume.volunteer ?? [])
const certifications = sortCertifications(resume.certifications ?? [])
const open = lang === "en" ? " (" : "（"
const close = lang === "en" ? ")" : "）"
const comma = lang === "en" ? ", " : "，"
// 演講日期格式和頁尾「最後更新」相同（中文 2026/06/29、英文 Jun 29, 2026）；
// YYYY-MM-DD 會被當成 UTC 午夜，換成台北時間仍是同一天
const talkDate = (date: string) => formatLastUpdated(new Date(date), lang)

// linkedTags：作品的技術標籤有文章時連到文章列表（005 FR-9）
const { projects, linkedTags } = await useFeaturedProjects()
const { items: writing } = useWriting()
const { items: talks } = useTalks()
useSeoMeta({ description: () => about.value?.description })
</script>

<style scoped>
.story :deep(p + p) {
  margin-top: 1em;
}
</style>
