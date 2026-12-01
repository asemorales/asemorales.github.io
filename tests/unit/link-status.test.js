import { describe, expect, it } from "vitest";
import { update, urlsIn } from "../../scripts/link-status.js";
import { linksIn } from "../../src/lib/links.js";

describe("link status", () => {
  it("finds markdown links and autolinks", () => {
    expect(linksIn('[a](https://a.org/x) <https://b.org> [c](#local) [d](https://d.org "Title")')).toEqual([
      "https://a.org/x",
      "https://b.org",
      "https://d.org",
    ]);
  });

  it("keeps parentheses that belong to a URL", () => {
    expect(linksIn("[a](https://a.org/x_(y)) [b](https://b.org/x_(y)_z) ([c](https://c.org))")).toEqual([
      "https://a.org/x_(y)",
      "https://b.org/x_(y)_z",
      "https://c.org",
    ]);
  });

  it("reads URLs from several of lychee's maps", () => {
    const report = { fail_map: { "a.md": [{ url: "https://a.org" }] }, error_map: { "b.md": [{ url: "https://b.org" }] } };
    expect(urlsIn(report, ["fail_map", "error_map", "excluded_map"])).toEqual(new Set(["https://a.org", "https://b.org"]));
  });

  it("keeps the status of a link that lychee excluded", () => {
    const status = { "https://a.invalid": { firstSeen: "2026-01-01", failures: 2, deadSince: "2026-01-08" } };
    expect(update(status, ["https://a.invalid"], new Set(), "2026-01-15", new Set(["https://a.invalid"]))).toEqual(status);
  });

  it("marks a link dead after two failed runs, marks it live after a pass, and drops unlinked ones", () => {
    let status = update({}, ["https://a.org", "https://b.org"], new Set(["https://a.org"]), "2026-01-01");
    expect(status["https://a.org"]).toEqual({ firstSeen: "2026-01-01", failures: 1 });
    status = update(status, ["https://a.org", "https://b.org"], new Set(["https://a.org"]), "2026-01-08");
    expect(status["https://a.org"]).toEqual({ firstSeen: "2026-01-01", failures: 2, deadSince: "2026-01-08" });
    status = update(status, ["https://a.org", "https://b.org"], new Set(["https://a.org"]), "2026-01-15");
    expect(status["https://a.org"].deadSince).toBe("2026-01-08");
    status = update(status, ["https://a.org"], new Set(), "2026-01-22");
    expect(status).toEqual({ "https://a.org": { firstSeen: "2026-01-01", failures: 0 } });
  });
});
