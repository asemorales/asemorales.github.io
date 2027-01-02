---
title: "Colophon"
date: 2026-10-27
updated: 2026-10-27
tags: ["paratext"]
unlisted: true
---

This page includes details on the making of this site.

Written by Ase Morales, also known by Irish Danielle Morales.

***

## Tools

Set in [Source Serif 4](https://github.com/adobe-fonts/source-serif) and [DM Mono](https://github.com/googlefonts/dm-mono). Pages are built with [Astro](https://astro.build/) and styled with [Tailwind CSS](https://tailwindcss.com/). Math is rendered with [MathJax](https://www.mathjax.org/) and code is highlighted with [Shiki](https://shiki.style/). This site is hosted on [GitHub Pages](https://pages.github.com/) with analytics from [Umami](https://umami.is/).

## Workflow

I write in [Obsidian](https://obsidian.md/) and use [Obsidian Sync](https://obsidian.md/sync) across my devices. I loosely follow [Steph Ango's](https://stephango.com/) [method for using Obsidian](https://stephango.com/vault), with several modifications based on my own preferences and for compatibility with this site.

I dedicate a folder for content to be published, which includes attachments, notes, and annotations for popovers on external links. I then run a custom `npm run sync` command to pull content from my vault to this site.

Styled components in notes, such as quotes, epigraphs, definitions, figure captions, and status boxes are written as callouts in Obsidian, then rendered by the site depending on the type of callout. Math and code blocks are rendered as is. Footnotes are rendered as either citations (if the footnote starts with `cite-`) or sidenotes (for all other cases). Highlights are rendered with pairs of == around text.

## Archiving external links

To account for [linkrot](https://en.wikipedia.org/wiki/Link_rot), [CI](https://en.wikipedia.org/wiki/Continuous_integration) is configured to archive new external links through the [Wayback Machine](https://web.archive.org/) and substitute dead links with archived copies.

## Epistemic status

>[!quote] [Orson Welles](https://en.wikipedia.org/wiki/Orson_Welles), In an interview on how he achieved the technical feats in [Citizen Kane](https://en.wikipedia.org/wiki/Citizen_Kane)
>Ignorance. Ignorance. Sheer ignorance. You know, there’s no confidence to equal it. It’s only when you know something about a profession, I think, that you’re timid, or careful

I believe it is a good practice to state one's [epistemic status](https://mail.emcawiki.net/Epistemic_Status) (i.e. confidence in one's claims, as in [epistemic certainty](https://plato.stanford.edu/entries/certainty/#KinCer)) in writing. However, while other authors accomplish this with a brief upfront note at the start of the article, I believe it is better to specify epistemic status throughout the content of the article itself.

In terms of practical benefit, this allows the text to better stand by itself when carried over to different mediums (i.e. audio, feedreaders). In terms of epistemological benefit, this also allows the author to be more specific about the epistemic status of subclaims within the article, as compared to an article-wide epistemic status which states only the author's confidence in the overarching claim of the article. This also confers the benefit of [hedging](https://en.wikipedia.org/wiki/Hedge_%28linguistics%29)closer to a claim, such that if the statements containing the claim are quoted or taken out of context from the article, epistemic status is carried over with it.

## L-system garden

>[!quote]Fernando Pessoa, *[The Book of Disquiet](https://en.wikipedia.org/wiki/The_Book_of_Disquiet)*
>Since we cannot extract beauty from life, let us at least extract beauty from our inability to extract beauty from life. Let us make of our failure a victory, something proud and positive, complete with pillars, majesty and spiritual aquiescence.

I wanted to simulate a complex system in my site's footer, and at first I considered [cellular automata](https://en.wikipedia.org/wiki/Cellular_automaton). [D0L-systems](https://en.wikipedia.org/wiki/L-system) are fascinating[^2], but not complex systems. At best, they are an attempt to mimic the complexity of life.

I settled on L-systems for the simple reason that when I chose, I hadn't seen a single tree in a week. In my earliest writings long before I started this site, I would walk to universities because those were the only places you could find a forest in the whole city. It was there I sat under trees and lied on the grass and experienced such an amazement in the complexity of life, and there I would write.

The algorithms for the L-systems here are taken from [The Algorithmic Beauty of Plants](https://algorithmicbotany.org/papers/). A few details:
- Light attenuation based on Monsi–Saeki theory
- Plants wither, drop seeds/petals, and regrow over time
- Hover to rustle plants
- Tap to grow new plants[^1]

Wildlife is generated based on how often I wrote or updated a note in the past 30 days. This includes fireflies whose behavior syncs based on the [Kuromato model](https://en.wikipedia.org/wiki/Kuramoto_model), snails, birds, spiders, and caterpillars that transform into butterflies.

## Note graph

The graph on the homepage is inspired by the graph view in Obsidian, which displays notes and links between them. Notes are arranged by date of creation, with the earliest notes at the topmost and latest at the bottom. A few details:
- Layout is computed at build time (to render on browsers without JavaScript)
- Zoom with touchscreen gestures, `Ctrl+scroll`, or the `+` and `-` buttons on hover
- Display popovers and highlight note in contents on node hover

## Library

>[!quote]Jorge Luis Borges, *Poema des los dones* (Translation mine[^8])
>I, who once imagined Paradise /
>as though disguised to be a library

Items in the [[published/paratext/library|library]] are pulled from my [Open Library](https://openlibrary.org/)[^3] and [Readwise Reader](https://readwise.io/read) accounts. The status and tags of each item are stored in a note in my Obsidian vault. Book covers and descriptions are from Open Library. When missing, I try to add the details to Open Library as a way to enforce a system that includes contributing to open source in my day-to-day life[^4]. Claude is used to standardize titles and authors, pull English translations for foreign titles, generate tags per work, and hide duplicates present in both my Open Library and Readwise Reader accounts[^6].

The algorithm for suggesting what I should read next selects items from my library[^7] based on the following criteria. In descending priority:
1. Order of prerequisites
2. Spaced repetition
3. Interleaving topics with recently finished books
4. Non-interference with topics of books currently being read
5. Genre alternates between fiction and non-fiction
6. Books for which I have physical copies are spaced out to avoid digital fatigue

The library was created with a few goals:
1. Avoid [collector's fallacy](https://zettelkasten.de/posts/collectors-fallacy/) by nudging me to catch up with my backlog of saved items through a personalized [recommender system](https://en.wikipedia.org/wiki/Recommender_system) of what to read next in my library
2. Centralize my collection across my Open Library, Readwise, Substack, and physical library[^5]
3. Use a system that makes contributing to open source part of my daily routine

## Miscellaneous

Source code is available on [GitHub](https://github.com/asemorales/asemorales.github.io) under AGPL 3.0. My personal writing is available under CC BY-SA 4.0.

For a full list of this site's features, see [[lorem-ipsum|this page]].

[^1]: If the maximum allowed plants for your window size has already been reached, or if the plant would lack light to grow, an existing plant will wither to accommodate the new plant.

[^2]: And literal [digital gardens](https://www.eastgate.com/garden/Enter.html) :)

[^3]: I previously used Goodreads to keep track of my reading list, before eventually migrating my library to Open Library. I find that the recommender system for books on Open Library/Internet Archive seems to be better suited for historical, niche, and technical books compared to that of Goodreads. Goodreads tends to lean towards popular books and fiction, and thus recommendations seem to be more weighted by popularity, which is a disadvantage when seeking technical material. The Goodreads API to pull from a user's library has also been deprecated.

[^4]: That is, I am frequently annoyed when book covers or information are missing from my library, so much so that I would go out of my way to fix it. Open source is driven only secondly by altruism, and [firstly by spite.](https://www.hendrik-erz.de/post/dedication-social-pressure-and-spite)

[^5]: This also makes it convenient to analyze my reading habits by exporting data from my centralized digital library.

[^6]: Also see [[tech-to-automate-input|using technology to control the quantity and quality of what you consume.]]

[^7]: To clarify, the "Next to read" algorithm does not find new material for me outside the library. It simply selects items from my existing library.

[^8]: These lines are more popularly misquoted and translated as "Paradise will be a kind of library." The original lines, *"yo, que me figuraba el Paraíso bajo la especie de una biblioteca."* is closer in literal meaning to "I, who imagined Paradise in the appearance of a library". The original stanza (from which this appears as the last two lines) uses an ABBA rhyming scheme in [hendecasyllable](https://en.wikipedia.org/wiki/Hendecasyllable) with stress on the 1st, 6th, and 10th syllables. To preserve some of the original's rhythm and rhyme, I translated these lines into iambic pentameter, with assonance and internal rhyme.
