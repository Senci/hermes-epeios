---
title: Write a document
description: File names, frontmatter, folders and translations.
order: 90
---

## Create the file

The path of a file decides its address:

| File                             | Address              |
| -------------------------------- | -------------------- |
| `src/content/en/index.md`        | `/docs`              |
| `src/content/en/writing.md`      | `/docs/writing`      |
| `src/content/en/guides/index.md` | `/docs/guides`       |
| `src/content/en/guides/first.md` | `/docs/guides/first` |

Each file starts with frontmatter. The build stops and names the file when a field is missing or misspelled.

```yaml
---
title: Write a document
description: One sentence for search results and the top of the page.
order: 90
---
```

`order` is optional. Lower numbers come first in the navigation.

## Structure the text

The title becomes the main heading, so begin with second-level headings (`##`). Headings of the second and third
level appear in the table of contents.

Links that start with a slash, such as `/docs/writing`, keep readers in their language.

## Group documents

A folder is a group in the navigation. It needs an `index.md`, which gives the group its title and position.

## Translate a document

Put the translation at the same path below its locale: `src/content/de/writing.md` for this page. Until it exists,
readers see the document in the base language with a note.

## Use components

Documents are compiled to Svelte, so they can import components and run code. Treat them like source files, and do
not build text from people you do not trust.
