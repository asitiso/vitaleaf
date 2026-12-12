import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "app/globals.css"), "utf8");
const homeEnd = css.indexOf("/* Product detail */");
const mobileStart = css.lastIndexOf("@media (max-width: 620px) {", homeEnd);
const homeStart = css.indexOf("/* Home merchandising */");
const base = homeStart === -1 || mobileStart === -1 ? "" : css.slice(homeStart, mobileStart);
const mobile = mobileStart === -1 ? "" : css.slice(mobileStart, homeEnd);

const ruleFrom = (source: string, selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return source.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
};
const rule = (selector: string): string => ruleFrom(mobile, selector);
const baseRule = (selector: string): string => ruleFrom(base, selector);

describe("mobile home discovery contract", () => {

  it("groups proof points and the sample notice without repeated page gaps", () => {
    expect(baseRule(".home-proof-stack")).toMatch(/display:\s*grid/);
    expect(baseRule(".home-proof-stack")).toMatch(/gap:\s*8px/);
    expect(baseRule(".home-trust-bar")).toMatch(/padding:\s*12px\s+10px/);
  });


  it("reduces the trust bar to one-line proof points", () => {
    expect(rule(".home-trust-bar span")).toMatch(/display:\s*none/);
  });

  it("shows the home-first search only on mobile", () => {
    expect(baseRule(".home-mobile-search")).toMatch(/display:\s*none/);
    expect(rule(".home-mobile-search")).toMatch(/display:\s*flex/);
  });

  it("keeps four desktop products and exposes a two-row swipe rail on mobile", () => {
    const overflowCards = ".home-product-section > .product-grid > .product-card:nth-child(n + 5)";
    const mobileGrid = rule(".home-product-section > .product-grid");

    expect(baseRule(overflowCards)).toMatch(/display:\s*none/);
    expect(rule(overflowCards)).toMatch(/display:\s*block/);
    expect(mobileGrid).toMatch(/grid-template-rows:\s*repeat\(2,\s*auto\)/);
    expect(mobileGrid).toMatch(/grid-auto-flow:\s*column/);
    expect(mobileGrid).toMatch(/overflow-x:\s*auto/);
    expect(mobileGrid).toMatch(/scroll-snap-type:\s*x\s+mandatory/);
  });

  it("keeps age tabs on one horizontal line instead of stacking Korean syllables", () => {
    expect(rule(".home-age-tabs a")).toMatch(/flex:\s*0\s+0\s+auto/);
    expect(rule(".home-age-tabs a")).toMatch(/white-space:\s*nowrap/);
  });
});
