---
title: The Mentorship – Skill Exchange Platform
summary: A volunteer-built platform where ~120 members post requests and trade skills.
cover: /images/projects/mentorship-exchange
coverAlt: "Screenshot of the skill exchange platform's landing page in Chinese: a blurred blue underwater illustration with a lighthouse logo, tagline and start button in the center, and a round lens on the right showing the artwork in focus"
category: [community]
tech: [nextjs, react, typescript]
period: 2026-08 – 2026-10
role: Initial architecture, front-end and API development (team project)
featured: true
order: 1
links:
  - label: Website
    url: https://thementorship.tw/exchange
  - label: GitHub
    url: https://github.com/thementorship-tw/thementorship-exchange-app
---

## Background

Members of The Mentorship Program each bring different strengths. This platform lets them post what they want to learn and what they can teach, then find someone to trade skills with. It is built by a team of volunteers and open only to the current cohort of about 120 members.

## My Role

This was a team project. I was mainly responsible for:

- Initial architecture: Next.js, Drizzle ORM, Turso and GitHub Actions CI
- The landing page's visuals and animation
- The login flow: Google sign-in with Auth.js, allowlist checks and login error messages
- The exchange list: list API, filter UI, pagination and auto-refresh

The rest of the product was built together with my teammates.

## Challenges & Solutions

### Paging through a list that keeps changing

With page numbers, a new post pushes everything down while someone is paging, so they see the same post twice. The list uses keyset pagination instead: it remembers the time and id of the last item, and the next page continues from there, unaffected by new posts.

### Refreshing without interrupting the reader

The list checks for new content in the background. If the reader is at the top, the new list replaces the old one. If they have scrolled down, they only see a notice and choose when to update.

### Letting only members in

Google sign-in tells us who someone is, not whether they are a member. So login also checks an allowlist of members. When the check or the login fails, the message depends on the reason, so people know what to do next.

### Keeping the database and the code in sync

When several people work at once, it is easy to change the schema and forget the migration. CI regenerates the migrations and blocks the change if the result differs from what was committed.

## Outcome

- The platform is live and open to the program's eighth cohort
- The team built later features on the same architecture and CI
