export type Product = {
  id: string;
  type: string;
  brand: string;
  model: string;
  rating: string;
  description: string;
  priceNgn: number;
};

export const TYPE_ORDER = ["Inverter", "Battery", "Solar Panel", "All-in-One / Solar Generator"];
export const STORAGE_KEY = "eb-installer-equipment-order-v1";

export const formatNgn = (n: number) => "₦" + Math.round(n).toLocaleString("en-NG");
export const formatNgnPdf = (n: number) => "NGN " + Math.round(n).toLocaleString("en-NG");
export const itemName = (p: Product) => `${p.brand} ${p.model || p.rating}`.trim();

const compact = (s: string) => s.toLowerCase().replace(/[\s\-_/]+/g, "");

export function matchesSearch(p: Product, query: string): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [p.brand, p.model, p.rating, p.type, p.description].join(" ").toLowerCase();
  const hayC = compact(hay);
  const fullC = compact(query);
  if (fullC && hayC.includes(fullC)) return true;
  return words.every((w) => hay.includes(w) || hayC.includes(compact(w)));
}

/** Returns [group, value] — group 0 = power (kW), 1 = energy (kWh), 2 = unparseable. */
export function parseRating(r: string): [number, number] {
  const m = /(\d+(?:\.\d+)?)\s*(kwh|wh|kva|kw|w)\b/i.exec(r ?? "");
  if (!m) return [2, 0];
  const v = parseFloat(m[1] ?? "0");
  const u = (m[2] ?? "").toLowerCase();
  if (u === "w") return [0, v / 1000];
  if (u === "kw" || u === "kva") return [0, v];
  if (u === "wh") return [1, v / 1000];
  return [1, v];
}

export function compareRating(a: string, b: string): number {
  const [ga, va] = parseRating(a);
  const [gb, vb] = parseRating(b);
  return ga - gb || va - vb;
}

const typeIdx = (t: string) => {
  const i = TYPE_ORDER.indexOf(t);
  return i < 0 ? 99 : i;
};

export type SortKey = "recommended" | "type" | "brand" | "model" | "rating" | "description" | "price";

const textCmp = (a: string, b: string, dir: number) => {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return dir * a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
};

export function sortProducts(list: Product[], key: SortKey, dir: 1 | -1, original: Map<string, number>): Product[] {
  const idx = (p: Product) => original.get(p.id) ?? 0;
  const cmp = (a: Product, b: Product): number => {
    switch (key) {
      case "recommended":
        return typeIdx(a.type) - typeIdx(b.type) || compareRating(a.rating, b.rating) || priceCmp(a, b, 1);
      case "type":
        return dir * (typeIdx(a.type) - typeIdx(b.type));
      case "brand":
        return textCmp(a.brand, b.brand, dir);
      case "model":
        return textCmp(a.model, b.model, dir);
      case "description":
        return textCmp(a.description, b.description, dir);
      case "rating": {
        const ga = parseRating(a.rating)[0], gb = parseRating(b.rating)[0];
        if (ga === 2 && gb !== 2) return 1;
        if (gb === 2 && ga !== 2) return -1;
        return dir * compareRating(a.rating, b.rating);
      }
      case "price":
        return priceCmp(a, b, dir);
    }
  };
  return [...list].sort((a, b) => cmp(a, b) || idx(a) - idx(b));
}

function priceCmp(a: Product, b: Product, dir: number) {
  if (!a.priceNgn && !b.priceNgn) return 0;
  if (!a.priceNgn) return 1;
  if (!b.priceNgn) return -1;
  return dir * (a.priceNgn - b.priceNgn);
}

export function makeOrderRef(d = new Date()): string {
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < 4; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `EB-${ymd}-${s}`;
}
