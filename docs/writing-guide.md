# Writing a post (by hand or with AI)

A post is one Markdown file: front matter for the fields, then the article. In the admin, open **Posts → New**, then **Import .md** (or **Paste Markdown**). The editor fills the title, slug, TL;DR, technologies, AI summary and article. Check them, add a cover image, then save or publish.

## The format

```markdown
---
title: How I cut database load by 60% with a read-through cache
slug: read-through-cache
tldr: >
  Bulk jobs were hitting PostgreSQL for the same reference data thousands of times.
  A small Redis read-through cache, shared by the parallel consumers, fixed it.
technologies: [TypeScript, NestJS, Redis, PostgreSQL, Kafka]
aiSummary: >
  Plain-text summary of the whole post for AI assistants, in 3 to 6 sentences.
canonical: https://example.com/original-post
---

The article starts here. No "# Title" line: the page shows the title.

## A section

Text, **bold**, `inline code`, [links](https://example.com).
```

| Field          | Required | Notes                                                                                           |
| -------------- | -------- | ----------------------------------------------------------------------------------------------- |
| `title`        | yes      | Up to 200 characters.                                                                           |
| `slug`         | no       | The URL: `/blog/<slug>`. Made from the title when left out. Lowercase words and hyphens.        |
| `tldr`         | yes      | 2–3 sentences, up to 500 characters. Shown on cards, at the top of the post and in email.       |
| `technologies` | no       | Names as they appear under **Technologies** in the admin. Unknown ones are listed after import. |
| `aiSummary`    | no       | Up to 1,200 characters, plain text.                                                             |
| `canonical`    | no       | Only if the post was first published somewhere else.                                            |

Long values can use `>` and continue on indented lines, as above. Lists can be `[a, b]` or one `- item` per line.

## What the article can use

- Headings `##` and `###` (they get anchor links and a table of contents). Don't use `#`.
- Code blocks with a language, which is highlighted: ` ```ts `, ` ```sql `, ` ```bash `.
- Tables, task lists `- [ ]`, ~~strikethrough~~ and footnotes `[^1]` (GitHub-flavored Markdown).
- Callouts:

  ```markdown
  > [!NOTE]
  > Useful background.
  ```

  Kinds: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.

- Images on their own line, with alt text and an optional caption in quotes:
  `![Architecture diagram](/media/images/2026/12/abc.webp "How the pieces fit")`.
  Upload images in the editor (button, paste or drop) to get their `/media/...` path. For an imported post, leave a placeholder like `![TODO: diagram of the queue](TODO)` and replace it after uploading.
- Raw HTML is not rendered.

## A prompt for AI

Paste this, then your notes, draft, transcript or code:

````text
Turn the material below into a blog post for my developer portfolio.

Output only one Markdown document in exactly this format, with nothing before or after it:

---
title: <specific, plain title, under 70 characters>
slug: <3-6 lowercase words joined by hyphens>
tldr: >
  <2-3 sentences, under 400 characters: the problem and the result>
technologies: [<the main technologies, e.g. TypeScript, PostgreSQL>]
aiSummary: >
  <3-6 plain-text sentences summarizing the whole post, with no Markdown>
---

<the article>

Rules for the article:
- Do not repeat the title as a "# " heading. Use "## " for sections and "### " below them.
- First person, plain and direct. Short paragraphs. Explain why, not only what.
- Start with the problem and its context, then the approach, then results with real
  numbers from my material (never invent numbers), then what I would do differently.
- Code in fenced blocks with a language tag (```ts, ```sql, ```bash). Keep snippets short
  and only what matters.
- Use callouts sparingly: a line "> [!TIP]" (or NOTE, IMPORTANT, WARNING, CAUTION)
  followed by "> text" lines.
- Where a diagram or screenshot would help, put a placeholder on its own line:
  ![TODO: what the image should show](TODO)
- No raw HTML. No closing "In conclusion" section. No emojis.

Material:
<paste here>
````

Then import the result, upload any images, replace the `TODO` placeholders, preview, and publish.
