---
name: library-cleanup
description: Clean up the library tables in the vault. Translate non-English titles, fix broken titles and author names, fill in missing authors, tag untagged items, and mark Readwise copies of Open Library books. Use when the user asks to clean up, tidy, or fix the library.
---

# Library cleanup

Edit the shelf files in `$VAULT/published/paratext/library/`. Each file holds the table for one status, such as `to-read.md`. Read `VAULT` from `.env`. Never edit `src/content` or `src/data` by hand.

`npm run sync:library` keeps the title and author cells of existing rows, so your edits stay after the next sync.

## Rules

- Change only the Title text, Author, Type, and Tags cells. Never change a link or the Source cell. Never move or reorder rows.
- Keep prerequisite links (`after [Title](url)`) as they are.
- Check every fact that you add. Use the item's link, Open Library, Crossref, arXiv, or the publisher's page. If you cannot confirm a fact, leave the cell as it is and report the row to the user.

## Find the rows

Parse the rows with `parseRow` from `src/lib/library.js`. The file name gives the status of its rows. Read every row. Do not rely only on pattern matches, because many problems look normal to a regular expression.

## Fix titles

- Translate a non-English title to its standard English title. Example: "Le Deuxième Sexe" becomes "The Second Sex". Keep the original title when English readers know the work by it, such as "Les Misérables" or "Pensées".
- Replace a broken title with the real title of the work. Broken titles include bot checks ("Making sure you're not a bot!", "Just a moment..."), file names ("chatmo 32", "rsta.2024.0533"), site names ("The Orwell Foundation"), and journal names.
- Remove text that is not part of the title: series names in parentheses, edition notes, dates, "by Author", and site suffixes such as "| Oxford Academic".
- Move an inverted article to the front: "Friendly Introduction to Mathematical Logic, A" becomes "A Friendly Introduction to Mathematical Logic".
- Use title case for books. Keep the published casing for papers and web pages.
- Replace styled Unicode letters (𝐷𝑟𝑎𝑐𝑢𝑙𝑎) with plain letters.

## Fix authors

- Write each name in its standard English form: "Fiódor Dostoievski" becomes "Fyodor Dostoevsky", and "刘慈欣" becomes "Liu Cixin".
- List every author of the work, separated by commas. Open Library often gives only the first author.
- Fill in a missing author. For a Wikipedia article, write "Wikipedia contributors". For an organization with no named author, write the organization's name.

## Fix types

- Use "Research article" for a journal paper, a conference paper, a book chapter, or a preprint, even when the link is a DOI or a PDF.
- Use "Website" for blog posts, encyclopedia entries, courses, and videos.

## Add tags

- Add tags to each row that has no tags, or only `#owned` or `#skip`. Skip rows marked `#copy`.
- Give each row two to four tags. Use tags that the table already uses, and add a new tag only when no existing tag fits.
- Add `#paper` to each research article, as the other research articles have it.

## Mark copies

A Readwise row can be a copy of an Open Library book. Add `#copy` to the Tags cell of each copy. Rows marked `#copy` are hidden on the site, so each book shows once, with its Open Library link and status.

- A Readwise row is a copy when one title starts the other, after case and punctuation are removed, and the two rows share an author's surname. Find these rows with `isCopy` from `scripts/books.js`. Pass it the row's item and the items from `src/data/books.json`.
- Check each match before you mark it. Do not mark a different work by the same author, such as an article that summarizes the book.
- Also mark a copy that `isCopy` misses, such as a copy with a translated title, when you confirm that it is the same work.
- Sync marks new rows itself. Report each row that you mark to the user, so that the user can remove a wrong mark.

## Check the result

1. Run `node -e 'import("./src/lib/library.js").then(async (m) => { const fs = await import("node:fs/promises"); const shelves = Object.fromEntries(await Promise.all(m.STATUSES.map(async (s) => [s, await fs.readFile(`${process.argv[1]}/${s}.md`, "utf8").catch(() => "")]))); console.log(m.parseLibrary(shelves).problems); })' "$VAULT/published/paratext/library"`. The output must be `[]`.
2. Run `npm run sync` to copy the vault into the site.
3. Report to the user the rows you could not fix.
