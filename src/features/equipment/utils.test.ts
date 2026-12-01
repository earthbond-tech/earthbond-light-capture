import { describe, it, expect } from "vitest";
import { matchesSearch, sortProducts, formatNgn, type Product } from "./utils";

const mk = (id: string, o: Partial<Product>): Product => ({ id, type: "Inverter", brand: "Deye", model: "", rating: "", description: "", priceNgn: 0, ...o });

describe("equipment search", () => {
  const p = mk("a", { model: "SUN-16K-SG01", rating: "16 kW" });
  it("matches spaced and compacted queries", () => {
    expect(matchesSearch(p, "deye 16 kw")).toBe(true);
    expect(matchesSearch(p, "16kw")).toBe(true);
    expect(matchesSearch(p, "sun16k")).toBe(true);
    expect(matchesSearch(p, "pylontech")).toBe(false);
  });
});

describe("equipment sorting", () => {
  const list = [mk("1", { rating: "5 kWh", priceNgn: 0 }), mk("2", { rating: "500 W", priceNgn: 900 }), mk("3", { rating: "6 kW", priceNgn: 100 }), mk("4", { rating: "n/a", priceNgn: 50 })];
  const orig = new Map(list.map((p, i) => [p.id, i]));
  it("puts power before energy and unparsed last", () => {
    expect(sortProducts(list, "rating", 1, orig).map((p) => p.id)).toEqual(["2", "3", "1", "4"]);
  });
  it("keeps unpriced items last in both directions", () => {
    expect(sortProducts(list, "price", 1, orig).map((p) => p.id)).toEqual(["4", "3", "2", "1"]);
    expect(sortProducts(list, "price", -1, orig).map((p) => p.id)).toEqual(["2", "3", "4", "1"]);
  });
  it("formats naira with no decimals", () => {
    expect(formatNgn(2310000)).toBe("₦2,310,000");
  });
});

import { powerKw, meetsMinRating } from "./utils";
describe("minimum rating", () => {
  it("filters kWh ratings by minimum energy without converting power to energy", () => {
    expect(meetsMinRating("16 kWh", "16", "kWh")).toBe(true);
    expect(meetsMinRating("5 kWh", "10", "kWh")).toBe(false);
    expect(meetsMinRating("5000 Wh", "5", "kWh")).toBe(true);
    expect(meetsMinRating("16 kW", "1", "kWh")).toBe(false);
    expect(meetsMinRating("5 kW / 10 kWh", "10", "kWh")).toBe(true);
    expect(meetsMinRating("n/a", "1", "kWh")).toBe(false);
    expect(meetsMinRating("16 kW", "", "kWh")).toBe(true);
  });
  it("converts kVA ×0.8 and W ÷1000 to kW", () => {
    expect(powerKw("10 kVA")).toBeCloseTo(8);
    expect(powerKw("620 W")).toBeCloseTo(0.62);
    expect(powerKw("16 kWh")).toBeNull();
  });
  it("compares across units", () => {
    expect(meetsMinRating("8 kW", "10", "kVA")).toBe(true);
    expect(meetsMinRating("6 kVA", "5", "kW")).toBe(false);
    expect(meetsMinRating("620 W", "0.6", "kW")).toBe(true);
    expect(meetsMinRating("5 kW", "5000", "W")).toBe(true);
    expect(meetsMinRating("16 kWh", "1", "kW")).toBe(false);
    expect(meetsMinRating("16 kWh", "", "kW")).toBe(true);
  });
});
