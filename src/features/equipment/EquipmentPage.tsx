import { useEffect, useMemo, useRef, useState } from "react";
import productsData from "@/data/equipment-products.json";
import {
  type Product, type SortKey, TYPE_ORDER, STORAGE_KEY,
  meetsMinRating, type RatingUnit, formatNgn, itemName, matchesSearch, sortProducts, makeOrderRef,
} from "./utils";
import type { OrderDetails } from "./pdf";
import { notifyEquipmentOrder } from "@/lib/equipment-order.functions";

const PRODUCTS = productsData as Product[];
const ORIGINAL = new Map(PRODUCTS.map((p, i) => [p.id, i]));
const IDS = new Set(PRODUCTS.map((p) => p.id));
const CDN = "https://do6wuyfmofuoh.cloudfront.net/static/images/";

const NAV = [
  ["Shop Solar", "https://shop.earthbond.co/"],
  ["For Installers", "https://earthbond.co/installers"],
  ["Sell Solar", "https://earthbond.co/affiliates"],
  ["How It Works", "https://earthbond.co/how-it-works"],
  ["Blog", "https://earthbond.co/post"],
] as const;

function TypeIcon({ type }: { type: string }) {
  const icons =
    type === "Solar Panel" ? ["panel.svg"]
    : type === "Inverter" ? ["inverter.svg"]
    : type === "Battery" ? ["battery.svg"]
    : type.startsWith("All-in-One") ? ["inverter.svg", "battery.svg"]
    : [];
  return <span className="eb-icons">{icons.map((i) => <img key={i} src={CDN + i} alt="" />)}</span>;
}

type Order = Record<string, number>;
const EMPTY_DETAILS: OrderDetails = { firstName: "", lastName: "", company: "", address: "", tin: "", whatsapp: "", phone: "", email: "", notes: "" };
const DETAIL_FIELDS: { key: keyof OrderDetails; label: string; type: string }[] = [
  { key: "firstName", label: "First name", type: "text" },
  { key: "lastName", label: "Last name", type: "text" },
  { key: "company", label: "Company", type: "text" },
  { key: "address", label: "Delivery address", type: "textarea" },
  { key: "tin", label: "TIN", type: "text" },
  { key: "whatsapp", label: "WhatsApp", type: "tel" },
  { key: "phone", label: "Phone", type: "tel" },
  { key: "notes", label: "Notes", type: "textarea" },
  { key: "email", label: "Email", type: "email" },
];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const detailsComplete = (d: OrderDetails) =>
  DETAIL_FIELDS.every((f) => (d[f.key] ?? "").trim() !== "") && EMAIL_RE.test(d.email.trim());
const clampQty = (n: number) => Math.max(0, Math.min(9999, Math.floor(Number.isFinite(n) ? n : 0)));

function Stepper({ product, qty, setQty }: { product: Product; qty: number; setQty: (id: string, q: number) => void }) {
  const [text, setText] = useState(String(qty));
  useEffect(() => setText(String(qty)), [qty]);
  const name = itemName(product);
  return (
    <span className="eb-stepper">
      <button type="button" aria-label={`Decrease quantity for ${name}`} onClick={() => setQty(product.id, qty - 1)}>−</button>
      <input
        type="number" inputMode="numeric" min={0} max={9999} aria-label={`Quantity for ${name}`} value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (e.target.value !== "") setQty(product.id, clampQty(parseInt(e.target.value, 10)));
        }}
        onBlur={() => { if (text === "") setText(String(qty)); }}
      />
      <button type="button" aria-label={`Increase quantity for ${name}`} onClick={() => setQty(product.id, qty + 1)}>+</button>
    </span>
  );
}

function QtyControl({ product, qty, setQty }: { product: Product; qty: number; setQty: (id: string, q: number) => void }) {
  if (!product.priceNgn) return <button type="button" className="eb-btn-add" disabled>Ask for price</button>;
  if (qty === 0)
    return (
      <button type="button" className="eb-btn-add" aria-label={`Add ${product.brand} ${product.model || product.rating} to order`} onClick={() => setQty(product.id, 1)}>
        Add
      </button>
    );
  return <Stepper product={product} qty={qty} setQty={setQty} />;
}

function Price({ p }: { p: Product }) {
  return p.priceNgn ? <span className="eb-price">{formatNgn(p.priceNgn)}</span> : <span className="eb-noprice">No price listed</span>;
}

const MOBILE_SORTS: { label: string; key: SortKey; dir: 1 | -1 }[] = [
  { label: "Recommended", key: "recommended", dir: 1 },
  { label: "Price: low to high", key: "price", dir: 1 },
  { label: "Price: high to low", key: "price", dir: -1 },
  { label: "Rating: small to large", key: "rating", dir: 1 },
  { label: "Rating: large to small", key: "rating", dir: -1 },
  { label: "Brand A–Z", key: "brand", dir: 1 },
  { label: "Model A–Z", key: "model", dir: 1 },
];

export function EquipmentPage() {
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [rating, setRating] = useState("");
  const [unit, setUnit] = useState<RatingUnit>("kW");
  const [type, setType] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "recommended", dir: 1 });
  const [order, setOrder] = useState<Order>({});
  const [details, setDetails] = useState<OrderDetails>(EMPTY_DETAILS);
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: Order; details?: Partial<OrderDetails> };
        const items: Order = {};
        for (const [id, q] of Object.entries(parsed.items ?? {})) {
          const n = clampQty(Number(q));
          if (IDS.has(id) && n > 0) items[id] = n;
        }
        setOrder(items);
        const saved = parsed.details ?? {};
        setDetails(Object.fromEntries(Object.keys(EMPTY_DETAILS).map((k) => [k, typeof saved[k as keyof OrderDetails] === "string" ? saved[k as keyof OrderDetails] : ""])) as OrderDetails);
      }
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: order, details })); } catch { /* ignore */ }
  }, [order, details, loaded]);

  const setQty = (id: string, q: number) => {
    const n = clampQty(q);
    setOrder((o) => {
      const next = { ...o };
      if (n <= 0) delete next[id];
      else next[id] = n;
      return next;
    });
  };

  const brands = useMemo(() => [...new Set(PRODUCTS.map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })), []);
  const types = useMemo(() => {
    const present = [...new Set(PRODUCTS.map((p) => p.type))];
    return [...TYPE_ORDER.filter((t) => present.includes(t)), ...present.filter((t) => !TYPE_ORDER.includes(t))];
  }, []);

  const baseFiltered = useMemo(
    () => PRODUCTS.filter((p) => (!brand || p.brand === brand) && meetsMinRating(p.rating, rating, unit) && matchesSearch(p, search)),
    [search, brand, rating, unit],
  );
  const typeCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const p of baseFiltered) c[p.type] = (c[p.type] ?? 0) + 1;
    return c;
  }, [baseFiltered]);
  const visible = useMemo(
    () => sortProducts(baseFiltered.filter((p) => !type || p.type === type), sort.key, sort.dir, ORIGINAL),
    [baseFiltered, type, sort],
  );

  const filtersActive = !!(search || brand || rating || type);
  const clearFilters = () => { setSearch(""); setBrand(""); setRating(""); setType(""); };

  const lines = useMemo(
    () => PRODUCTS.filter((p) => order[p.id]).map((p) => ({ product: p, qty: order[p.id] ?? 0 })),
    [order],
  );
  const total = lines.reduce((s, l) => s + l.qty * l.product.priceNgn, 0);
  const itemCount = lines.reduce((s, l) => s + l.qty, 0);

  const headerSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const download = async () => {
    setBusy(true);
    setStatus(null);
    const ref = makeOrderRef();
    try {
      const { buildOrderPdf } = await import("./pdf");
      const pdfBase64 = await buildOrderPdf(lines, details, ref);
      const res = await notifyEquipmentOrder({ data: {
        ref, pdfBase64, details, total,
        lines: lines.map((l) => ({ name: itemName(l.product), qty: l.qty, amount: l.qty * l.product.priceNgn })),
      } }).catch(() => ({ ok: false }));
      setStatus(res.ok
        ? { ok: true, msg: `Saved order ${ref} and sent it to Earthbond` }
        : { ok: false, msg: `Saved order ${ref}, but we couldn't send it to Earthbond. Please send the PDF to installer@earthbond.co.` });
    } catch (e) {
      setStatus({ ok: false, msg: `Could not create the PDF. ${e instanceof Error ? e.message : ""}`.trim() });
    } finally {
      setBusy(false);
    }
  };

  // Bottom sheet: Escape + focus trap
  const sheetRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!sheetOpen) return;
    const el = sheetRef.current;
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>("button, input, select, textarea, summary, a[href]") ?? []).filter((f) => !f.hasAttribute("disabled"));
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setSheetOpen(false); return; }
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0]!, last = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      openerRef.current?.focus();
    };
  }, [sheetOpen]);

  const orderPanel = (inSheet: boolean) => (
    <div className="eb-order">
      <div className="eb-order-head">
        <h2 className="eb-order-title">Your order {itemCount > 0 && <span className="eb-badge">{itemCount}</span>}</h2>
        {inSheet && <button type="button" className="eb-x" aria-label="Close order" onClick={() => setSheetOpen(false)}>×</button>}
      </div>
      {lines.length === 0 ? (
        <p style={{ fontSize: 14, color: "var(--eb-muted)" }}>No items yet. Use Add on any product.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {lines.map(({ product, qty }) => (
            <div className="eb-line" key={product.id}>
              <div>
                <div className="eb-line-name">{itemName(product)}</div>
                <div className="eb-small">{product.rating} · {product.type}</div>
              </div>
              <div className="eb-line-amt">
                {formatNgn(qty * product.priceNgn)}
                <button type="button" className="eb-x" aria-label={`Remove ${itemName(product)}`} onClick={() => setQty(product.id, 0)}>×</button>
              </div>
              <div style={{ gridColumn: "1 / -1" }}><Stepper product={product} qty={qty} setQty={setQty} /></div>
            </div>
          ))}
        </div>
      )}
      <div className="eb-total" aria-live="polite"><span>Total</span><span>{formatNgn(total)}</span></div>
      <details className="eb-details" open>
        <summary>Your details (all required)</summary>
        <div className="eb-details-body">
          {DETAIL_FIELDS.map((f) => {
            const id = `eb-${f.key}-${inSheet ? "s" : "d"}`;
            const onChange = (e: { target: { value: string } }) => setDetails((d) => ({ ...d, [f.key]: e.target.value }));
            return (
              <div key={f.key}>
                <label className="eb-label" htmlFor={id}>{f.label} *</label>
                {f.type === "textarea"
                  ? <textarea id={id} className="eb-input" required placeholder={f.key === "notes" ? "Site, delivery date, anything else" : undefined} value={details[f.key]} onChange={onChange} />
                  : <input id={id} className="eb-input" required type={f.type} value={details[f.key]} onChange={onChange} />}
              </div>
            );
          })}
        </div>
      </details>
      {lines.length > 0 && !detailsComplete(details) && <p className="eb-small">Fill in all your details (with a valid email) to download the PDF.</p>}
      <button type="button" className="eb-btn eb-btn-primary" style={{ width: "100%" }} disabled={lines.length === 0 || busy || !detailsComplete(details)} onClick={download}>
        {busy ? "Preparing PDF…" : "Download order as PDF"}
      </button>
      <div aria-live="polite">{status && <div className={`eb-status ${status.ok ? "ok" : "err"}`}>{status.msg}</div>}</div>
      {lines.length > 0 && (
        <button type="button" className="eb-link-btn" style={{ alignSelf: "flex-start" }} onClick={() => { if (window.confirm("Clear all items from your order?")) { setOrder({}); setStatus(null); } }}>
          Clear order
        </button>
      )}
      <p className="eb-small">Approved catalogue brands only. Installer prices from the November 2026 list. Prices can change, so confirm availability before paying.</p>
    </div>
  );

  const sortArrow = (k: SortKey) => (sort.key === k ? (sort.dir === 1 ? "↑" : "↓") : "");
  const ariaSort = (k: SortKey) => (sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : "none");
  const cols: [SortKey, string][] = [["type", "Type"], ["brand", "Brand"], ["model", "Model number"], ["rating", "Rating"], ["description", "Description"], ["price", "Price"]];
  const mobileSortIdx = Math.max(0, MOBILE_SORTS.findIndex((s) => s.key === sort.key && s.dir === sort.dir));

  return (
    <div className="eb-equipment">
      <nav className="eb-nav" aria-label="Earthbond">
        <div className="eb-container">
          <a href="https://earthbond.co/" className="eb-logo" aria-label="Earthbond home">
            <img src={CDN + "dark_green_logo.webp"} width={56} height={40} alt="" />
            <img src={CDN + "earthbond_dark_green_logo.webp"} width={133} height={20} alt="Earthbond" />
          </a>
          <div className="eb-nav-links">{NAV.map(([l, h]) => <a key={h} href={h}>{l}</a>)}</div>
          <div className="eb-nav-right">
            <a className="eb-nav-login" href="https://earthbond.co/users/auth/login">Login</a>
            <button type="button" className="eb-nav-toggle" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((m) => !m)}>
              <img src={CDN + "navbarIconGreen.svg"} width={35} height={16} alt="" />
            </button>
          </div>
        </div>
        <div className={`eb-nav-drop${menuOpen ? " open" : ""}`}>
          {NAV.map(([l, h]) => <a key={h} href={h}>{l}</a>)}
          <a href="https://earthbond.co/users/auth/login">Login</a>
        </div>
      </nav>

      <header className="eb-header">
        <div className="eb-container">
          <h1 className="eb-h1">Installer Equipment Price List</h1>
          <p className="eb-lead">Approved inverters, batteries, panels and all-in-one systems at Earthbond installer prices. Add items to your order and download it as a PDF.</p>
          <p className="eb-small">November 2026 list · Prices in Naira (₦) · {PRODUCTS.length} products</p>
        </div>
      </header>

      <main className="eb-main">
        <div className="eb-container">
          <div className="eb-filter">
            <div className="eb-filter-row">
              <input className="eb-input eb-search" type="search" aria-label="Search products" placeholder="Search brand, model, rating or description (e.g. Deye 16 kW)" value={search} onChange={(e) => setSearch(e.target.value)} />
              <select className="eb-input" aria-label="Brand" value={brand} onChange={(e) => setBrand(e.target.value)}>
                <option value="">All brands</option>
                {brands.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              <div className="eb-min-rating">
                <input className="eb-input" type="number" inputMode="decimal" min="0" step="any" aria-label="Minimum rating" placeholder="Min. rating" value={rating} onChange={(e) => setRating(e.target.value)} />
                <select className="eb-input" aria-label="Rating unit" value={unit} onChange={(e) => setUnit(e.target.value as RatingUnit)}>
                  <option value="kW">kW</option>
                  <option value="kVA">kVA</option>
                  <option value="W">W</option>
                  <option value="kWh">kWh</option>
                </select>
              </div>
            </div>
            <div className="eb-chips" role="group" aria-label="Product type">
              <button type="button" className="eb-chip" aria-pressed={type === ""} onClick={() => setType("")}>
                All <span className="eb-chip-count">{baseFiltered.length}</span>
              </button>
              {types.map((t) => (
                <button key={t} type="button" className="eb-chip" aria-pressed={type === t} onClick={() => setType(type === t ? "" : t)}>
                  <TypeIcon type={t} /> {t} <span className="eb-chip-count">{typeCounts[t] ?? 0}</span>
                </button>
              ))}
              {filtersActive && <button type="button" className="eb-btn-sm-outline" onClick={clearFilters}>Clear filters</button>}
            </div>
          </div>

          <div className="eb-layout">
            <section aria-label="Products">
              <div className="eb-resultbar">
                <span className="eb-small" aria-live="polite">Showing {visible.length} of {PRODUCTS.length} products</span>
                <select className="eb-input eb-mobile-sort" aria-label="Sort" value={mobileSortIdx} onChange={(e) => { const s = MOBILE_SORTS[Number(e.target.value)]; if (s) setSort({ key: s.key, dir: s.dir }); }}>
                  {MOBILE_SORTS.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}
                </select>
              </div>

              {visible.length === 0 ? (
                <div className="eb-empty">
                  <p>No products match. Try a shorter search or clear the filters.</p>
                  <button type="button" className="eb-btn eb-btn-outline" onClick={clearFilters}>Clear filters</button>
                </div>
              ) : (
                <>
                  <div className="eb-table-card eb-desktop-only">
                    <table className="eb-table">
                      <thead>
                        <tr>
                          {cols.map(([k, l]) => (
                            <th key={k} aria-sort={ariaSort(k)} style={k === "price" ? { textAlign: "right" } : undefined}>
                              <button type="button" onClick={() => headerSort(k)}>{l} <span aria-hidden>{sortArrow(k)}</span></button>
                            </th>
                          ))}
                          <th>Qty</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visible.map((p) => (
                          <tr key={p.id}>
                            <td><span className="eb-type-cell"><TypeIcon type={p.type} />{p.type}</span></td>
                            <td>{p.brand}</td>
                            <td>{p.model || <span style={{ color: "var(--eb-muted)" }}>—</span>}</td>
                            <td style={{ whiteSpace: "nowrap" }}>{p.rating}</td>
                            <td><span className="eb-desc" title={p.description}>{p.description}</span></td>
                            <td style={{ textAlign: "right" }}><Price p={p} /></td>
                            <td><QtyControl product={p} qty={order[p.id] ?? 0} setQty={setQty} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="eb-cards eb-mobile-only">
                    {visible.map((p) => (
                      <article className="eb-card" key={p.id}>
                        <span className="eb-type-cell"><TypeIcon type={p.type} />{p.type}</span>
                        <h3 className="eb-card-title">{itemName(p)}</h3>
                        <div>{p.rating}</div>
                        <span className="eb-desc" title={p.description}>{p.description}</span>
                        <hr />
                        <div className="eb-card-foot"><Price p={p} /><QtyControl product={p} qty={order[p.id] ?? 0} setQty={setQty} /></div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </section>
            <aside className="eb-order-aside" aria-label="Your order">{orderPanel(false)}</aside>
          </div>
        </div>
      </main>

      <footer className="eb-footer">
        <div className="eb-container">
          <img src={CDN + "earthbond-footer-logo.svg"} width={213} height={45} alt="Earthbond" />
          <div className="eb-footer-links">
            <a href="https://shop.earthbond.co/">Shop Solar</a>
            <a href="https://earthbond.co/how-it-works">How it Works</a>
            <a href="https://earthbond.co/careers">Careers</a>
            <a href="https://earthbond.co/privacy-policy/">Privacy Policy</a>
            <a href="https://earthbond.co/terms-of-use/">Terms of Use</a>
          </div>
          <p className="eb-footer-copy">© 2026 Earthbond. All rights reserved.</p>
        </div>
      </footer>

      <div className="eb-bottombar">
        <div aria-live="polite">
          <div className="eb-bottombar-total">{formatNgn(total)}</div>
          <div className="eb-small">{itemCount} items</div>
        </div>
        <button ref={openerRef} type="button" className="eb-btn eb-btn-primary" onClick={() => setSheetOpen(true)}>View order</button>
      </div>
      {sheetOpen && (
        <div className="eb-sheet-wrap">
          <div className="eb-scrim" onClick={() => setSheetOpen(false)} />
          <div className="eb-sheet" ref={sheetRef} role="dialog" aria-modal="true" aria-label="Your order">{orderPanel(true)}</div>
        </div>
      )}
    </div>
  );
}
