import { domain } from "./links.js";

const papers = new Set(["arxiv", "doi"]);

function referenceName(card) {
  return papers.has(card?.kind) ? [...card.meta.slice(0, -1), card.title].join(", ") : null;
}

export function sourceEntry({ url, text, card, cited }) {
  return {
    text: (cited && referenceName(card)) || text,
    domain: domain(url),
  };
}
