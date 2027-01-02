import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import { canopy, establish, KINDS, spots, TREE } from "./lsystem.js";
import { COLORS, HANDLE } from "./site.js";
import { census, inhabit, ORDER } from "./wildlife.js";

export const WIDTH = 1200;
export const HEIGHT = 630;
const CACHE = "node_modules/.cache/og";

const { darkPage: PAGE, darkInk: INK, darkDim: DIM, darkFrame: FRAME } = COLORS;
const PLANTS = 20;
const SIDE = 0.25;
const SEED = 7;

const LOGO = `data:image/svg+xml;base64,${Buffer.from(
  readFileSync("public/favicon.svg", "utf8")
    .replace(/<style>[\s\S]*<\/style>/, "")
    .replace(/<rect[^>]*\/>/, "")
    .replace('viewBox="0 0 70 70"', 'viewBox="7.4 14.7 55.8 40.3"')
    .replace('class="glyph"', `fill="${INK}"`),
).toString("base64")}`;

let fonts;
const loadFonts = () =>
  (fonts ??= [
    ...[400, 600].map((weight) => ({
      name: "Source Serif 4",
      data: readFileSync(`src/assets/og/source-serif-4-${weight}.ttf`),
      weight,
      style: "normal",
    })),
    {
      name: "Source Serif 4",
      data: readFileSync("src/assets/og/source-serif-4-400-italic.ttf"),
      weight: 400,
      style: "italic",
    },
    { name: "DM Mono", data: readFileSync("src/assets/og/dm-mono.ttf"), weight: 400, style: "normal" },
    { name: "Source Han Serif", data: readFileSync("src/assets/og/source-han-serif-600.otf"), weight: 600, style: "normal" },
  ]);

const h = (type, style, children) => ({ type, props: { style, children } });

const wordmark = (text, size) =>
  text
    .split(/(m)/)
    .filter(Boolean)
    .map((part) => (part === "m" ? h("span", { margin: `0 ${size * 0.05}px` }, part) : part));

function layout({ title, home }) {
  const titleSize = title.length > 60 ? 52 : title.length > 30 ? 62 : 72;
  return h(
    "div",
    {
      width: "100%",
      height: "100%",
      boxSizing: "border-box",
      display: "flex",
      flexDirection: "column",
      padding: "72px 88px",
      backgroundColor: PAGE,
      color: INK,
      fontFamily: "Source Serif 4",
    },
    [
      h(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          gap: 28,
          margin: "auto 0",
          alignItems: "center",
          textAlign: "center",
        },
        home
          ? [
              { type: "img", props: { src: LOGO, width: 194, height: 140, style: { marginRight: 20 } } },
              h("div", { display: "flex", fontFamily: "DM Mono", fontSize: 48, lineHeight: 1.15 }, wordmark(title, 48)),
            ]
          : [
              { type: "img", props: { src: LOGO, width: 138, height: 100, style: { marginRight: 14 } } },
              h("div", { display: "block", lineClamp: 2, fontSize: titleSize, fontWeight: 600, lineHeight: 1.15 }, title),
              h("div", { display: "flex", fontFamily: "DM Mono", fontSize: 26, color: DIM }, wordmark(HANDLE, 26)),
            ],
      ),
    ],
  );
}

function seeded(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

const NODE = {
  setAttribute(name, value) {
    this.attrs[name] = String(value);
  },
  removeAttribute(name) {
    delete this.attrs[name];
  },
  append(...nodes) {
    for (const node of nodes) {
      node.remove();
      node.parent = this;
      this.children.push(node);
    }
  },
  appendChild(node) {
    this.append(node);
    return node;
  },
  before(node) {
    node.remove();
    node.parent = this.parent;
    this.parent.children.splice(this.parent.children.indexOf(this), 0, node);
  },
  remove() {
    this.parent?.children.splice(this.parent.children.indexOf(this), 1);
    this.parent = null;
  },
  replaceChildren() {
    this.children = [];
  },
};

function svgLayer() {
  const ownerDocument = { createElementNS: (_, tag) => Object.assign(Object.create(NODE), { tag, attrs: {}, children: [], ownerDocument }) };
  return ownerDocument.createElementNS(null, "g");
}

function markup({ tag, attrs, children }) {
  const { class: glow, ...rest } = attrs;
  const all = glow === "stroke-glow" ? { ...rest, stroke: INK } : rest;
  return `<${tag}${Object.entries(all)
    .map(([name, value]) => ` ${name}="${value}"`)
    .join("")}>${children.map(markup).join("")}</${tag}>`;
}

export function garden(random = seeded(SEED)) {
  const plot = canopy(WIDTH, HEIGHT);
  const small = KINDS.filter((kind) => kind !== TREE);
  const side = (x) => Math.abs(x - WIDTH / 2) > SIDE * WIDTH;
  const free = spots(PLANTS, WIDTH, random).sort((a, b) => side(b) - side(a) || random() - 0.5);
  for (const x of free) {
    if (!side(x) || !establish(plot, [TREE], x, HEIGHT, WIDTH, random)) establish(plot, small, x, HEIGHT, WIDTH, random);
  }
  const layer = svgLayer();
  inhabit(layer, {
    width: WIDTH,
    height: HEIGHT,
    garden: plot,
    visitors: census(ORDER.length, ORDER.length),
    standing: () => plot.plants,
    sow: () => {},
    touch: () => {},
    random,
  }).still();
  const plants = plot.plants.map((plant) => plant.layers.join("")).join("");
  return `<g fill="${FRAME}" stroke="${FRAME}"><path d="${plants}"/>${layer.children.map(markup).join("")}</g>`;
}

export function touchIcon() {
  return new Resvg(readFileSync("public/favicon.svg", "utf8"), { fitTo: { mode: "width", value: 180 }, background: PAGE }).render().asPng();
}

export async function ogImage({ title, home = false }) {
  const tree = layout({ title, home });
  const plants = home ? garden() : "";
  const key = createHash("sha256")
    .update(JSON.stringify(tree) + plants)
    .digest("hex")
    .slice(0, 16);
  const file = join(CACHE, `${key}.png`);
  try {
    return readFileSync(file);
  } catch {}
  const missing = (_, text) => {
    throw new Error(`OG fonts lack glyphs for "${text}" in "${title}". Run npm run fonts.`);
  };
  const options = { width: WIDTH, height: HEIGHT, fonts: loadFonts(), loadAdditionalAsset: missing };
  const svg = (await satori(tree, options)).replace(/<\/svg>$/, `${plants}</svg>`);
  const png = new Resvg(svg).render().asPng();
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(file, png);
  return png;
}
