import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodeHTML } from "entities";
import { clip } from "../src/lib/summary.js";
import { LEVEL_URL } from "../src/lib/library.js";
import { classify, notesByLink } from "../src/lib/links.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const CARDS = path.join(root, "src/data/cards.json");
const NOTES = path.join(root, "src/content/notes");
const AGENT = "asemorales.com card builder (+https://asemorales.com)";
const MIN_PARAGRAPH = 40;
const IGNORED_LINKS = new Set(["https://dead-link-test.invalid/page"]);

const decode = (s) => decodeHTML(s.replace(/<[^>]+>/g, "")).replace(/\u00a0/g, " ");

export function authorList(names) {
  if (names.length <= 3) return names.join(", ");
  return `${names[0]} et al.`;
}

export function parseArxiv(xml) {
  const entry = xml.match(/<entry>([\s\S]*?)<\/entry>/)?.[1];
  if (!entry) return null;
  const tag = (t) => decode(entry.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`))?.[1] ?? "").trim();
  const authors = [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)].map((m) => decode(m[1]).trim().split(/\s+/).at(-1));
  return {
    title: tag("title").replace(/\s+/g, " "),
    meta: [authorList(authors), tag("published").slice(0, 4), "arXiv"].filter(Boolean),
    text: clip(tag("summary")),
  };
}

export function parseCrossref({ message: m }) {
  const authors = (m.author ?? []).map((a) => a.family || a.name).filter(Boolean);
  const year = (m.issued ?? m.published)?.["date-parts"]?.[0]?.[0];
  return {
    title: decode(m.title?.[0] ?? ""),
    meta: [authorList(authors), year && String(year), decode(m["container-title"]?.[0] ?? "")].filter(Boolean),
    text: m.abstract ? clip(decode(m.abstract).replace(/^\s*Abstract\s*/i, "")) : "",
  };
}

export function openalexAbstract(r) {
  const words = [];
  for (const [word, positions] of Object.entries(r?.abstract_inverted_index ?? {})) for (const i of positions) words[i] = word;
  return clip(
    words
      .filter(Boolean)
      .join(" ")
      .replace(/^\s*Abstract\s*/i, ""),
  );
}

export function parseGithub(r) {
  return {
    title: r.full_name,
    meta: ["GitHub", `★ ${r.stargazers_count.toLocaleString("en")}`],
    text: (r.description ?? "").trim(),
  };
}

export function parseWikipedia(r) {
  return { title: r.title, meta: ["Wikipedia"], text: clip(r.extract ?? "") };
}

export function parseWikipediaSection({ line }, article, html) {
  const text = firstParagraph(html).replace(/(?<=[.!?])\s+[^.!?]*:$/, "");
  return text ? { title: decode(line), meta: ["Wikipedia", article], text } : null;
}

function firstParagraph(html) {
  const content = html.replace(/<(script|style|noscript|nav|header|footer|aside)\b[\s\S]*?<\/\1>/gi, "");
  const main = content.match(/<(?:main|article)\b[\s\S]*/i)?.[0] ?? content;
  for (const [, inner] of main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = clip(decode(inner));
    if (text.length >= MIN_PARAGRAPH) return text;
  }
  return "";
}

export function parsePage(html) {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  return title ? { title: decode(title).replace(/\s+/g, " ").trim(), meta: [], text: firstParagraph(html) } : null;
}

async function get(url, type = "json") {
  const headers = { "User-Agent": AGENT, Accept: type === "json" ? "application/json" : "text/html,application/xml" };
  if (type === "json" && url.startsWith("https://api.github.com/") && process.env.GITHUB_TOKEN)
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, redirect: "follow", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return type === "json" ? res.json() : (await res.text()).slice(0, 200000);
}

export async function fetchCard(url) {
  const c = classify(url);
  switch (c.kind) {
    case "github":
      return { kind: c.kind, ...parseGithub(await get(`https://api.github.com/repos/${c.id}`)) };
    case "arxiv":
      return { kind: c.kind, ...parseArxiv(await get(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(c.id)}`, "text")) };
    case "doi": {
      const card = parseCrossref(await get(`https://api.crossref.org/works/${encodeURIComponent(c.id)}`));
      if (!card.text) card.text = openalexAbstract(await get(`https://api.openalex.org/works/doi:${encodeURIComponent(c.id)}`).catch(() => null));
      return { kind: c.kind, ...card };
    }
    case "wikipedia": {
      const api = `https://${c.lang}.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&page=${c.id}`;
      const anchor = decodeURIComponent(new URL(url).hash.slice(1));
      if (anchor && !anchor.startsWith(":~:")) {
        const { parse } = await get(`${api}&prop=sections`);
        const section = parse?.sections?.find((s) => s.anchor === anchor);
        const html = section && (await get(`${api}&prop=text&section=${section.index}`)).parse?.text;
        const card = html && parseWikipediaSection(section, parse.title, html);
        if (card) return { kind: c.kind, ...card };
      }
      return { kind: c.kind, ...parseWikipedia(await get(`https://${c.lang}.wikipedia.org/api/rest_v1/page/summary/${c.id}`)) };
    }
    default: {
      const page = parsePage(await get(url, "text"));
      return page && { kind: c.kind, ...page };
    }
  }
}

async function main(refresh) {
  const cards = JSON.parse(await fs.readFile(CARDS, "utf8").catch(() => "{}"));
  const files = (await fs.readdir(NOTES)).filter((f) => f.endsWith(".md"));
  const notes = await Promise.all(files.map(async (f) => [f, await fs.readFile(path.join(NOTES, f), "utf8")]));
  const byLink = notesByLink(notes);
  const usedIn = (url) => `(in ${byLink.get(url)?.join(", ") ?? "the library"})`;
  const linked = [...new Set([...byLink.keys(), ...Object.values(LEVEL_URL)])].sort();
  const next = {};
  const warnings = [];
  for (const url of linked) {
    if (cards[url] && !refresh) {
      next[url] = cards[url];
      continue;
    }
    try {
      if (classify(url).kind === "pdf" || IGNORED_LINKS.has(url)) continue;
      const card = await fetchCard(url);
      if (card?.title) {
        next[url] = card;
        console.log(`card  ${url}`);
      } else warnings.push(`  none  ${url} ${usedIn(url)}`);
    } catch (e) {
      if (cards[url]) next[url] = cards[url];
      warnings.push(`  fail  ${url}: ${e.message} ${usedIn(url)}`);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  if (warnings.length) console.log(["\nThese external links returned warnings while generating popovers:", ...warnings].join("\n"));
  await fs.writeFile(CARDS, JSON.stringify(next, null, 2) + "\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv.includes("--refresh"));
