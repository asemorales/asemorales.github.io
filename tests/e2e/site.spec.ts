import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { ALIASES } from "../../src/lib/site.js";

const PAGES = ["/", "/lorem-ipsum/", "/library/", "/tags/test/", "/404.html"];
const LIGHT = "rgb(242, 236, 223)";
const DARK = "rgb(25, 22, 18)";

const background = (page: import("@playwright/test").Page) => page.locator("html").evaluate((el) => getComputedStyle(el).backgroundColor);

test.describe("pages", () => {
  for (const path of PAGES) {
    test(`${path} has no horizontal scroll`, async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test(`${path} passes axe`, async ({ page }, info) => {
      test.skip(info.project.name.includes("nojs"), "axe runs as page script");
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(results.violations).toEqual([]);
    });

    test(`${path} has a social image`, { tag: "@once" }, async ({ page, request }) => {
      await page.goto(path);
      const url = new URL((await page.locator('meta[property="og:image"]').getAttribute("content")) ?? "");
      await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", url.href);
      const res = await request.get(url.pathname);
      expect(res.ok()).toBe(true);
      expect(res.headers()["content-type"]).toBe("image/png");
    });
  }

  test("notes get their own social image", { tag: "@once" }, async ({ page }) => {
    await page.goto("/lorem-ipsum/");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/lorem-ipsum\/og\.png$/);
  });
});

test.describe("library", () => {
  test("lists its sections in the contents, lets the shelves run past the text column, and gives the next reads their reasons", async ({
    page,
    viewport,
    javaScriptEnabled,
  }) => {
    await page.goto("/library/");
    const links = page.locator("nav.toc a");
    expect(await links.count()).toBeGreaterThan(0);
    for (const href of await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")))) {
      await expect(page.locator(`:is(h2, h3)${href}`)).toBeVisible();
    }
    await expect(page.locator('main [href^="https://read.readwise.io"]')).toHaveCount(0);
    if (viewport!.width < 1200) return;
    if (javaScriptEnabled) {
      await page.locator("#next + .shelf .book").first().hover();
      await expect(page.locator("#link-popover .popover-reasons dt").first()).toBeVisible();
      await page.locator(".library h3 a").first().hover();
      await expect(page.locator("#link-popover")).toContainText("Wikipedia");
    }
    const right = (sel: string) => page.locator(sel).evaluate((el) => el.getBoundingClientRect().right);
    expect(await right(".library-wide")).toBeGreaterThan((await right(".library .column")) + 100);
  });

  test("caps each shelf at 14 items, or 21 on wide screens, and shows the rest on request", async ({ page, viewport, javaScriptEnabled }) => {
    await page.goto("/library/");
    const shelf = page.locator(".shelf:has(.shelf-more-wide)").first();
    test.skip((await shelf.count()) === 0, "needs a shelf with more than 21 items");
    const items = shelf.locator("li[data-search]");
    const more = shelf.locator(".shelf-more:visible");
    const shown = viewport!.width >= 1280 ? 21 : 14;
    await expect(shelf.locator("li[data-search]:visible")).toHaveCount(shown);
    await expect(more).toHaveText(`See +${(await items.count()) - shown} more`);
    if (javaScriptEnabled) {
      await page.locator("#library-search").fill((await items.last().getAttribute("data-search"))!);
      await expect(items.last()).toBeVisible();
      await expect(more).toHaveCount(0);
      await page.locator("#library-search").fill("");
    }
    await more.locator("label").click();
    await expect(more).toHaveCount(0);
    await expect(shelf.locator("li[data-search]:visible")).toHaveCount(await items.count());
  });

  test("filters the shelves by a search, tags, and type", async ({ page, javaScriptEnabled }) => {
    await page.goto("/library/");
    const input = page.locator("#library-search");
    if (!javaScriptEnabled) return expect(input).toBeHidden();
    const items = page.locator(".shelf li:visible");
    const all = await items.count();
    const words = await page.locator(".shelf li").first().getAttribute("data-search");
    await input.fill(words!);
    expect(await items.count()).toBeLessThan(all);
    await expect(items.first()).toBeVisible();
    await expect(page.locator(".library h2 .count:visible").first()).toHaveText(/^\(\d+ items?\)$/);
    await input.fill("");
    const badge = (filter: string) => page.locator(`.library-${filter} summary`).evaluate((el) => getComputedStyle(el, "::after").content);
    expect(await badge("tags")).toBe("none");
    expect(await badge("type")).toBe("none");
    await page.locator(".library-tags summary").click();
    const box = page.locator(".library-tags input").first();
    await box.check();
    expect(await badge("tags")).not.toBe("none");
    const tag = await box.getAttribute("value");
    expect(await items.count()).toBeLessThan(all);
    for (const tags of await items.evaluateAll((lis) => lis.map((li) => li.getAttribute("data-tags")!))) expect(tags.split(" ")).toContain(tag);
    await box.uncheck();
    await page.locator("h1").click();
    await expect(box).toBeHidden();
    await page.locator(".library-type summary").click();
    await page.locator('.library-type input[value="book"]').check();
    expect(await badge("type")).not.toBe("none");
    expect(await items.evaluateAll((lis) => lis.every((li) => li.getAttribute("data-type") === "book"))).toBe(true);
    await page.locator('.library-type input[value=""]').check();
    await input.fill("zzzzqqqq");
    await expect(items).toHaveCount(0);
    await expect(page.locator(".library-empty")).toHaveText("No items match.");
  });
});

test.describe("lorem ipsum page", () => {
  test("is built from the vault and kept private", { tag: "@once" }, async ({ page, request }) => {
    await page.goto("/lorem-ipsum/");
    await expect(page.locator("h1")).toHaveText("Lorem Ipsum");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    await expect(page.locator("article")).not.toContainText("Obsidian comments like this one");

    await page.goto("/");
    await expect(page.locator('.home-notes a[href="/lorem-ipsum/"]')).toHaveCount(0);

    const sitemap = await (await request.get("/sitemap-0.xml")).text();
    expect(sitemap).not.toContain("lorem-ipsum");
    expect(sitemap).toContain("acknowledgments");
  });

  test("sets body text and headings in Source Serif 4", { tag: "@once" }, async ({ page }) => {
    await page.goto("/lorem-ipsum/");
    const family = (sel: string) =>
      page
        .locator(sel)
        .first()
        .evaluate((el) => getComputedStyle(el).fontFamily);
    expect(await family("#typography + p")).toMatch(/^"?Source Serif 4"?,/);
    expect(await family("article h2")).toMatch(/^"?Source Serif 4"?,/);
  });
});

test.describe("search metadata", () => {
  const jsonLd = async (page: import("@playwright/test").Page) =>
    JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "");

  test("home title reads as the full name", { tag: "@once" }, async ({ page }) => {
    await page.goto("/");
    const title = page.locator("h1");
    expect(await title.evaluate((el) => el.textContent)).toBe("Ase Morales");
    const parts = await title.evaluate((el) => [...el.children].map((c) => c.textContent));
    for (const part of parts) expect("Ase Morales".split(" ")).toContain(part);
  });

  test("home page describes one site and one person, shared with articles", { tag: "@once" }, async ({ page }) => {
    await page.goto("/");
    const graph = (await jsonLd(page))["@graph"];
    const website = graph.filter((n: { "@type": string }) => n["@type"] === "WebSite");
    const person = graph.filter((n: { "@type": string }) => n["@type"] === "Person");
    expect(website).toHaveLength(1);
    expect(person).toHaveLength(1);
    expect(website[0].alternateName).toBe("asemorales");
    expect(person[0].alternateName).toEqual(ALIASES);

    await page.goto("/lorem-ipsum/");
    const { author } = await jsonLd(page);
    expect(author["@id"]).toBe(person[0]["@id"]);
    expect(author.alternateName).toEqual(person[0].alternateName);
  });

  test("no sitemap lastmod is earlier than its note's date", { tag: "@once" }, async ({ request }) => {
    const sitemap = await (await request.get("/sitemap-0.xml")).text();
    const entries = [...sitemap.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)];
    expect(entries.length).toBeGreaterThan(0);
    for (const [, loc, lastmod] of entries) {
      const html = await (await request.get(new URL(loc).pathname)).text();
      const published = html.match(/property="article:published_time" content="([^"]+)"/)?.[1];
      expect(published, loc).toBeDefined();
      expect(Date.parse(lastmod), loc).toBeGreaterThanOrEqual(Date.parse(published!));
    }
  });
});

test.describe("theme without JS", () => {
  test.skip(({ javaScriptEnabled }) => javaScriptEnabled !== false, "no-JS projects only");

  test("follows the system setting and hides the toggle", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/lorem-ipsum/");
    expect(await background(page)).toBe(DARK);
    await expect(page.locator(".theme-toggle:visible")).toBeHidden();
    await page.emulateMedia({ colorScheme: "light" });
    expect(await background(page)).toBe(LIGHT);
  });
});

test.describe("theme with JS", () => {
  test.skip(({ javaScriptEnabled }) => javaScriptEnabled === false, "JS projects only");

  test("cycles auto, light, and dark", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/lorem-ipsum/");
    const toggle = page.locator(".theme-toggle:visible");
    await expect(toggle).toBeVisible();
    await expect(toggle).toContainText("auto");
    expect(await background(page)).toBe(DARK);

    await toggle.click();
    await expect(toggle).toContainText("light");
    expect(await background(page)).toBe(LIGHT);

    await toggle.click();
    await expect(toggle).toContainText("dark");
    expect(await background(page)).toBe(DARK);

    await toggle.click();
    await expect(toggle).toContainText("auto");
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  });

  test("applies a saved theme before first paint", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/lorem-ipsum/");
    await page.evaluate(() => localStorage.setItem("theme", "light"));
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (!document.body) return;
        (window as unknown as { firstTheme?: string }).firstTheme = document.documentElement.dataset.theme;
        observer.disconnect();
      }).observe(document, { childList: true, subtree: true });
    });
    await page.reload();
    expect(await page.evaluate(() => (window as unknown as { firstTheme?: string }).firstTheme)).toBe("light");
    expect(await background(page)).toBe(LIGHT);
    await expect(page.locator(".theme-toggle:visible")).toContainText("light");
  });
});

test.describe("homepage", () => {
  test("filters the notes as you type, and shows them all without JS", async ({ page, javaScriptEnabled }) => {
    await page.goto("/");
    const items = page.locator(".home-notes :not(details) > ul > li");
    test.skip((await items.count()) === 0, "needs a listed note");
    const toggle = page.getByRole("button", { name: "Search" });
    if (javaScriptEnabled === false) {
      await expect(toggle).toBeHidden();
      for (const li of await items.all()) await expect(li).toBeVisible();
      return;
    }
    await toggle.click();
    await expect(page.locator("#search")).toBeFocused();
    const title = (await items.first().locator("a").textContent())!.trim();
    await page.locator("#search").fill(title);
    await expect(items.first()).toBeVisible();
    await page.locator("#search").fill("zzzz-no-such-note");
    await expect(page.locator(".home-notes li:visible")).toHaveCount(0);
    await expect(page.getByRole("status")).toHaveText("No notes match.");
    await expect(page.locator(".home-empty")).toContainText("zzzz-no-such-note");
    await page.keyboard.press("Escape");
    await expect(page.locator("#search")).toBeHidden();
    await expect(items.first()).toBeVisible();
    await expect(page.locator(".home-empty")).toBeHidden();
  });

  test("drops the see-more line once opened", async ({ page }) => {
    await page.goto("/");
    const more = page.locator(".home-list details").first();
    test.skip((await more.count()) === 0, "needs a topic with more notes than it shows");
    await more.locator("summary").click();
    await expect(more.locator("summary")).toBeHidden();
    await expect(more.locator("li").first()).toBeVisible();
  });

  test("graphs the notes, lights a note's row, and zooms", async ({ page, javaScriptEnabled }, info) => {
    await page.goto("/");
    const graph = page.getByRole("figure", { name: /^Graph of links between notes/ });
    const nodes = graph.locator("a");
    test.skip((await nodes.count()) === 0, "needs a listed note");
    await expect(nodes).toHaveCount(await page.locator(".home-notes section li").count());
    const zoomIn = graph.getByRole("button", { name: "Zoom in" });
    if (javaScriptEnabled === false) return await expect(zoomIn).toBeHidden();

    const node = nodes.first();
    const row = page.locator(`.home-notes section li:has(a[href="${await node.getAttribute("href")}"])`);
    await node.focus();
    await expect(row).toHaveClass(/lit/);
    await expect(node).toHaveClass(/lit/);
    if (info.project.name.startsWith("wide")) {
      await node.hover();
      await expect(page.locator("#link-popover .popover-title")).toHaveText((await row.locator("a").textContent())!);
    }
    await page.locator("#contents").click();
    await expect(row).not.toHaveClass(/lit/);

    const canvas = graph.locator(".graph-canvas");
    const { width } = (await canvas.boundingBox())!;
    await zoomIn.click();
    await zoomIn.click();
    const zoomed = async () => (await canvas.boundingBox())!.width;
    await expect.poll(zoomed).toBeGreaterThan(width * 2);
    await expect(graph).toHaveAttribute("data-labels");
    await page.keyboard.press("0");
    await expect.poll(zoomed).toBeCloseTo(width, 0);
  });

  test("links home once on every page but home", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveCount(0);
    for (const path of ["/lorem-ipsum/", "/tags/test/"]) {
      await page.goto(path);
      await expect(page.getByRole("link", { name: "Home", exact: true })).toBeVisible();
      await expect(page.locator("header").getByRole("link", { name: "Home", exact: true })).toHaveCount(0);
    }
  });

  test("redirects the old About page to the homepage introduction", async ({ page }) => {
    await page.goto("/about/");
    await expect(page).toHaveURL(/\/#introduction$/);
    await expect(page.locator("#introduction")).toBeVisible();
  });
});

test.describe("media modes", () => {
  test("print uses light colors under a saved dark theme", { tag: "@once" }, async ({ page }) => {
    await page.goto("/colophon/");
    await page.evaluate(() => localStorage.setItem("theme", "dark"));
    await page.reload();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  });

  test("icons keep their color in forced colors", { tag: "@once" }, async ({ page }) => {
    await page.goto("/colophon/");
    await page.emulateMedia({ forcedColors: "active" });
    const icon = page.locator(".site-home .icon");
    const color = await icon.evaluate((el) => getComputedStyle(el.parentElement!).color);
    await expect(icon).toHaveCSS("background-color", color);
  });
});

test.describe("feed", () => {
  test("the home field shows the URL and copies it on click", async ({ page, context, javaScriptEnabled, browserName }) => {
    await page.goto("/");
    const field = page.locator(".home-feed");
    await expect(field.getByRole("textbox", { name: "Atom feed URL" })).toHaveValue("https://asemorales.com/feed.xml");
    await expect(field.locator(".icon-rss")).toBeVisible();
    await expect(page.locator('head link[rel="me"]')).toHaveAttribute("href", "https://mathstodon.xyz/@ase");
    if (javaScriptEnabled === false) return await expect(field).not.toHaveAttribute("title");
    await expect(field).toHaveAttribute("title", "Click to copy feed URL");
    if (browserName !== "chromium") return;
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await field.click();
    await expect(field).toHaveAttribute("data-copied", "true");
    await expect(field.locator(".icon-check")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("https://asemorales.com/feed.xml");
  });

  test("is valid Atom, is advertised on every page, and omits unlisted notes", { tag: "@once" }, async ({ page, request }) => {
    const res = await request.get("/feed.xml");
    expect(res.headers()["content-type"]).toContain("xml");
    const xml = await res.text();
    await page.goto("/");
    await expect(page.locator('link[rel="alternate"][type="application/atom+xml"]')).toHaveAttribute("href", "/feed.xml");
    const parsed = await page.evaluate((s) => {
      const doc = new DOMParser().parseFromString(s, "application/xml");
      return {
        error: doc.querySelector("parsererror")?.textContent ?? null,
        root: doc.documentElement.namespaceURI,
        self: doc.querySelector('link[rel="self"]')?.getAttribute("href"),
      };
    }, xml);
    expect(parsed).toEqual({ error: null, root: "http://www.w3.org/2005/Atom", self: "https://asemorales.com/feed.xml" });
    expect(xml).not.toContain("acknowledgments");
    expect(xml).not.toContain("lorem-ipsum");
  });
});
