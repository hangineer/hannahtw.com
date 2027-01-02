---
# Example project for previewing the project list and detail page in pnpm dev. Projects have no draft field, so this also ships in production builds;
# replace it with a real project or delete it before launch (along with content/zh/projects/example-site.md and public/images/projects/example-site{,-en}.{webp,jpg})
title: Personal site hannahtw.com
summary: A bilingual Nuxt 4 personal site built with spec-driven development (SDD), accessible and fast.
cover: /images/projects/example-site-en
coverAlt: "Screenshot of the hannahtw.com home page: a dark blue background with Hannah's photo, introduction and navigation bar"
category: [design]
tech: [nuxt, vue, a11y]
period: 2026-11 – present
role: Design, development and content
featured: true
order: 2
links:
  - label: Website
    url: https://hannahtw.com
---

## Background

I wanted one place for my experience, projects and writing, so recruiters and fellow developers could quickly find what they're looking for. Before this, it was scattered across LinkedIn, slide decks and notes, with no single entry point.

## My Role

I did all of it: writing the specs, designing the visuals and tokens, front-end development, writing the content, and deployment.

## Challenges & Solutions

### Adding features within a JS budget

Every page has a fixed JS budget. After each new feature, I measure with Lighthouse and track down what grew:

- Sections with no interaction are not hydrated, so the browser never downloads those components
- Data is computed at build time and written into the page instead of being queried in the browser

```ts
// Example: select only the fields you need to keep the payload small
const tags = await queryCollection("blog_en").select("tags").all()
```

### Two languages

Content for each language lives separately but shares the same layout and validation rules. A missing field or a wrong format fails the build.

## Outcome

- Lighthouse performance, accessibility, best practices and SEO are all 95+ on every page
- Every acceptance criterion has a matching automated test
