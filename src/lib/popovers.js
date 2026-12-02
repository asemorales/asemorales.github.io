import { escapeText } from "entities";
import { slug } from "github-slugger";
import { fromHtml } from "hast-util-from-html";
import { toHtml } from "hast-util-to-html";
import { toText } from "hast-util-to-text";
import { glossaryEntries, parseTerm } from "./glossary.js";
import { classes } from "./hast.js";
import { domain } from "./links.js";
import { texToInlineSvg } from "./math.js";
import { clip, EPIGRAPH, plain } from "./summary.js";

const NOTE_SUMMARY = 500;
const QUOTE = new RegExp(EPIGRAPH.source, "im");
const HEADING = /^h[2-6]$/;
const BLOCKS = new Set(["p", "blockquote", "ul", "ol"]);
const BLOCK_CLASSES = new Set(["status", "math-block"]);
const DROP_TAGS = new Set(["img", "picture", "input", "button"]);
const DROP_CLASSES = new Set(["anchor", "block-tools", "cite-ref", "sidenote", "sidenote-number", "sidenote-ref"]);

export function noteCard(title, html) {
  return { title, html: preview(blocks(html)) };
}

export function headingCards(html) {
  const nodes = blocks(html);
  const out = {};
  nodes.forEach((node, i) => {
    if (!HEADING.test(node.tagName) || !node.properties.id) return;
    out[node.properties.id] = { title: toText(clean(node)[0]).trim(), html: preview(nodes.slice(i + 1)) };
  });
  return out;
}

const blocks = (html) => fromHtml(html, { fragment: true }).children.filter((n) => n.type === "element");

function preview(nodes) {
  const out = [];
  let left = NOTE_SUMMARY;
  for (const node of nodes) {
    if (left <= 0 || HEADING.test(node.tagName)) break;
    if (!BLOCKS.has(node.tagName) && !classes(node).some((c) => BLOCK_CLASSES.has(c))) continue;
    const [block] = clean(node);
    const length = block ? toText(block).trim().length : 0;
    if (!length) continue;
    out.push(block);
    left -= length;
  }
  return out.length ? toHtml(out) : undefined;
}

function clean(node) {
  if (node.type !== "element" || node.tagName === "svg") return [node];
  if (DROP_TAGS.has(node.tagName) || classes(node).some((c) => DROP_CLASSES.has(c))) return [];
  const children = node.children.flatMap(clean);
  if (node.tagName === "a") return children;
  const properties = { ...node.properties };
  delete properties.id;
  delete properties.dataTex;
  return [{ ...node, properties, children }];
}

export function termCards(markdown) {
  const out = {};
  for (const [heading, definition] of glossaryEntries(markdown)) {
    const term = parseTerm(heading);
    if (!term) continue;
    const [main, ...rest] = definition.split(/^#{1,6} +(.+?) *$/m);
    const [first, ...sections] = definitionParts(main);
    for (let i = 0; i < rest.length; i += 2) {
      const [part, ...quotes] = definitionParts(rest[i + 1]);
      sections.push({ title: rest[i], ...part }, ...quotes);
    }
    out[slug(heading)] = { title: term.word, type: term.type, ...first, sections };
  }
  return out;
}

function definitionParts(markdown) {
  const [lead, ...pieces] = markdown.split(QUOTE);
  const parts = [{ paragraphs: definitionBlocks(lead) }];
  for (let i = 0; i < pieces.length; i += 3) {
    const epigraph = { text: clip(plain(unquote(pieces[i + 1])), NOTE_SUMMARY), by: plain(pieces[i]) };
    parts.push({ epigraph, paragraphs: definitionBlocks(pieces[i + 2]) });
  }
  return parts.length > 1 && !parts[0].paragraphs.length ? parts.slice(1) : parts;
}

function definitionBlocks(markdown) {
  const body = markdown.trim();
  return body
    ? clipParagraphs(
        body.split(/\n\s*\n|\n(?=\s*(?:\d+\.|[-*+])\s)/).map((block) => plain(unquote(block).replace(/^\s*[-*+]\s/, "• "))),
        NOTE_SUMMARY,
      )
    : [];
}

const unquote = (markdown) => markdown.replace(/^>\s?/gm, "");

export function linkCard({ url, text, card, annotation, deadSince }) {
  const annotated = annotation && preview(blocks(annotation.html));
  const out = {
    title: annotation?.title || card?.title || text,
    meta: card?.meta?.length ? card.meta : [domain(url)],
    ...(annotated ? { html: annotated } : { paragraphs: card?.text ? [card.text] : [] }),
  };
  if (deadSince !== undefined) out.dead = "This redirects to an archived copy since the source is no longer available.";
  return out;
}

export function paragraphHtml(paragraph) {
  return paragraph
    .split(/(\$[^$\n]+\$)/)
    .map((part, i) => (i % 2 ? texToInlineSvg(part.slice(1, -1)) : escapeText(part)))
    .join("");
}

function clipParagraphs(paragraphs, max) {
  const out = [];
  let left = max;
  for (const p of paragraphs) {
    if (left <= 0) break;
    const c = clip(p, left);
    out.push(c);
    left -= c.length;
    if (c.length < p.length) break;
  }
  return out;
}
