import { describe, expect, it } from "vitest";
import { garden, HEIGHT, ogImage, WIDTH } from "../../src/lib/og.js";

describe("ogImage", () => {
  it("draws a 1200 × 630 PNG", async () => {
    const png = await ogImage({ title: "Lorem Ipsum" });
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([WIDTH, HEIGHT]);
  });

  it("fails on a title that the OG fonts cannot draw", async () => {
    await expect(ogImage({ title: "한국어" })).rejects.toThrow("npm run fonts");
  });

  it("grows the same garden with its visitors on every build, so the cached image stays valid", () => {
    const drawn = garden();
    expect(drawn).toBe(garden());
    expect(drawn).toContain('stroke="#efe6d6"');
    expect(drawn).not.toContain('visibility="hidden"');
  });
});
