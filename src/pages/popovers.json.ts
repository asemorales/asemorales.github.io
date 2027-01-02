import { getCollection } from "astro:content";
import books from "../data/books.json";
import cards from "../data/cards.json";
import library from "../data/library.json";
import linkStatus from "../data/links-status.json";
import { archived } from "../lib/dead-links.js";
import { GLOSSARY } from "../lib/glossary.js";
import { day } from "../lib/date.js";
import { bookCards, LEVEL_LABEL, LEVEL_URL, nextReads, shelve } from "../lib/library.js";
import { linkedSources } from "../lib/notes";
import type { CardText } from "../types";
import { headingCards, linkCard, noteCard, paragraphHtml, termCards } from "../lib/popovers.js";

function renderText(card: CardText) {
  card.paragraphs = card.paragraphs?.map(paragraphHtml);
  if (card.epigraph) card.epigraph.text = paragraphHtml(card.epigraph.text);
  card.sections?.forEach(renderText);
}

export async function GET() {
  const notes = await getCollection("notes");
  const annotations = new Map((await getCollection("annotations")).map((a) => [a.data.url, { title: a.data.title, html: a.rendered?.html ?? "" }]));
  const cardData = cards as Record<string, { title: string; meta: string[]; text: string }>;
  const out: Record<string, unknown> = {};
  for (const note of notes) {
    const html = note.rendered?.html ?? "";
    out[`/${note.id}/`] = noteCard(note.data.title, html);
    const sections = { ...headingCards(html), ...(note.id === GLOSSARY ? termCards(note.body ?? "") : {}) };
    for (const [id, card] of Object.entries(sections)) out[`/${note.id}/#${id}`] = card;
    for (const { url, text } of await linkedSources(note)) {
      if (out[url]) continue;
      const dead = archived(url, linkStatus);
      const card = linkCard({
        url,
        text,
        card: cardData[url],
        annotation: annotations.get(url),
        deadSince: dead ? (dead.since ?? "") : undefined,
      });
      out[url] = card;
      if (dead) out[dead.href] = card;
    }
  }
  for (const [level, url] of Object.entries(LEVEL_URL)) {
    out[url] ??= linkCard({
      url,
      text: LEVEL_LABEL[level as keyof typeof LEVEL_LABEL],
      card: cardData[url],
      annotation: undefined,
      deadSince: undefined,
    });
  }
  for (const [url, annotation] of annotations) {
    out[url] ??= linkCard({ url, text: annotation.title, card: cardData[url], annotation, deadSince: undefined });
  }
  (Object.values(out) as CardText[]).forEach(renderText);
  const shelved = shelve(books, library);
  Object.assign(out, bookCards(shelved, nextReads(shelved, day(new Date()))));
  return new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json" } });
}
