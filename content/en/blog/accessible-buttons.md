---
# Preview post (Hannah wants to see the current post layout): replace with a real post or delete before launch, together with the zh version
title: Building a button everyone can press
description: Buttons look simple, but keyboards, screen readers and contrast all matter. Here are the habits I use to check buttons on my site.
date: 2026-12-28
tags: [a11y, vue]
---

Buttons are the most common element on a web page, and also the easiest to overlook. Being clickable with a mouse doesn't mean everyone can press it.

## Use `<button>`, not `<div>`

A `<div @click>` looks clickable, but you can't Tab to it, and screen readers won't announce it as a button. Use `<button>` and you get all of that for free.

```vue
<!-- Avoid -->
<div class="btn" @click="save">Save</div>

<!-- Better -->
<button type="button" @click="save">Save</button>
```

## Make focus visible

Keyboard users rely on the focus ring to know where they are. Don't remove `outline`; if the default looks off, design a clear one of your own.

- Focus ring contrast of at least 3:1 against the background
- Show it only for keyboard use with `:focus-visible`

## Text contrast

Button text needs a contrast ratio of at least 4.5:1 against its background. Light gray text on white is hard for many people to read.

### How to check

Browser dev tools show contrast ratios, and tools like axe can scan a whole page at once.

> Good accessibility usually makes things smoother for everyone.

There's more about me on the [About](/en/about) page.
