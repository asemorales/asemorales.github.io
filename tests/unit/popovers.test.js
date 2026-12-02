import { describe, expect, it } from "vitest";
import { headingCards, linkCard, noteCard, paragraphHtml, termCards } from "../../src/lib/popovers.js";
import { clip } from "../../src/lib/summary.js";

describe("popover cards", () => {
  it("keep a note's opening blocks with their markup, up to about 500 characters", () => {
    const long = `<p>${"Fifty characters of plain text in this paragraph. ".repeat(10)}</p>`;
    const html =
      '<blockquote><p>The <em>universe</em>.</p><footer>Borges</footer></blockquote>\n<aside class="status"><p>Draft.</p></aside>' +
      `<div class="math-block" data-tex="x"><mjx-container><svg><use id="g"></use></svg><mjx-assistive-mml><math><mi>x</mi></math></mjx-assistive-mml></mjx-container></div><figure><img src="a.png"></figure>${long}<p>Cut.</p>`;
    expect(noteCard("Note", html)).toEqual({
      title: "Note",
      html: `<blockquote><p>The <em>universe</em>.</p><footer>Borges</footer></blockquote><aside class="status"><p>Draft.</p></aside><div class="math-block"><mjx-container><svg><use id="g"></use></svg><mjx-assistive-mml><math><mi>x</mi></math></mjx-assistive-mml></mjx-container></div>${long}`,
    });
  });

  it("strip links, ids, and sidenotes from a preview", () => {
    const html =
      '<p id="x">See <a href="/a/" id="link-1">A</a>.<label class="sidenote-number">[a]</label><input class="margin-toggle"><span class="sidenote">Aside.</span><sup class="cite-ref"><a href="#c">1</a></sup></p>';
    expect(noteCard("Note", html).html).toBe("<p>See A.</p>");
  });

  it("key each heading's opening blocks by its id, up to the next heading", () => {
    const html =
      '<p>Intro.</p><h2 id="first">First <em>one</em><a class="anchor" href="#first"></a></h2><ul><li>Under.</li></ul><h3 id="empty">Empty</h3><h2 id="last">Last</h2><p>Mine.</p>';
    expect(headingCards(html)).toEqual({
      first: { title: "First one", html: "<ul><li>Under.</li></ul>" },
      empty: { title: "Empty" },
      last: { title: "Last", html: "<p>Mine.</p>" },
    });
  });

  it("key each glossary term's definition callout by its id, with its sections", () => {
    const md =
      "Intro.\n\n## foo (noun)\n\n> [!definition]\n> 1. *One* sense.\n> 2. Another.\n>\n> ### Examples\n>\n> - a foo\n> - b foo\n>\n> ### Etymology\n>\n> > [!quote] Smith, *Words*\n> > From bar.\n\n" +
      "## bar (verb)\n\n> [!definition]\n> To bar.\n>\n> Again.\n\n[^1]: Not part of the definition.\n";
    expect(termCards(md)).toEqual({
      "foo-noun": {
        title: "foo",
        type: "noun",
        paragraphs: ["1. One sense.", "2. Another."],
        sections: [
          { title: "Examples", paragraphs: ["• a foo", "• b foo"] },
          { title: "Etymology", epigraph: { text: "From bar.", by: "Smith, Words" }, paragraphs: [] },
        ],
      },
      "bar-verb": { title: "bar", type: "verb", paragraphs: ["To bar.", "Again."], sections: [] },
    });
  });

  it("keep a term's attributed quotes in place, wherever they fall in the definition", () => {
    const md =
      "## foo (noun)\n\n> [!definition]\n> A foo.\n>\n> > [!quote] Smith\n> > Quoted.\n>\n> After.\n>\n> ### Etymology\n>\n> From bar.\n>\n> > [!quote] Tao\n> > Also quoted.\n";
    expect(termCards(md)["foo-noun"]).toEqual({
      title: "foo",
      type: "noun",
      paragraphs: ["A foo."],
      sections: [
        { epigraph: { text: "Quoted.", by: "Smith" }, paragraphs: ["After."] },
        { title: "Etymology", paragraphs: ["From bar."] },
        { epigraph: { text: "Also quoted.", by: "Tao" }, paragraphs: [] },
      ],
    });
  });

  it("prefer a card to the link text", () => {
    const card = { title: "Repo", meta: ["JS", "★ 3"], text: "A repo." };
    expect(linkCard({ url: "https://github.com/a/b", text: "a/b", card })).toEqual({ title: "Repo", meta: ["JS", "★ 3"], paragraphs: ["A repo."] });
    expect(linkCard({ url: "https://www.x.org/p", text: "X" })).toEqual({ title: "X", meta: ["x.org"], paragraphs: [] });
  });

  it("prefer an annotation to the source's first paragraph", () => {
    const card = { title: "Repo", meta: [], text: "From the source." };
    const url = "https://x.org";
    const title = "Mine";
    expect(linkCard({ url, text: "X", card, annotation: { title, html: "<blockquote><p>Quoted.</p></blockquote><p>Mine.</p>" } }).html).toBe(
      "<blockquote><p>Quoted.</p></blockquote><p>Mine.</p>",
    );
    expect(linkCard({ url, text: "X", card, annotation: { title, html: "<figure></figure>" } }).paragraphs).toEqual(["From the source."]);
  });

  it("prefer an annotation's title to the card's", () => {
    const card = { title: "Repo", meta: [], text: "From the source." };
    expect(linkCard({ url: "https://x.org", text: "X", card, annotation: { title: "Mine", html: "<p>Text.</p>" } }).title).toBe("Mine");
  });

  it("show when a link is dead", () => {
    expect(linkCard({ url: "https://x.org", text: "X", deadSince: "2026-01-02" }).dead).toBe(
      "This redirects to an archived copy since the source is no longer available.",
    );
  });

  it("clip at a sentence, or at a word with an ellipsis", () => {
    expect(clip("One two three. Four five six.", 20)).toBe("One two three.");
    expect(clip("One two. Three four five six.", 20)).toBe("One two. Three four…");
    expect(clip("Onetwothree fourfive sixseven", 20)).toBe("Onetwothree…");
  });
});

describe("paragraphHtml", () => {
  it("escapes text and draws inline math as SVG", () => {
    const html = paragraphHtml("a < b, and $x^2$ too");
    expect(html).toMatch(/^a &lt; b, and <mjx-container[^>]*jax="SVG"[^>]*aria-label="x\^2"[^>]*><svg[^>]*aria-hidden="true"/);
    expect(html).toMatch(/<\/mjx-container> too$/);
  });
});
