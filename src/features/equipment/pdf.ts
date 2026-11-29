import type { Product } from "./utils";
import { formatNgnPdf, itemName } from "./utils";

export type OrderDetails = {
  firstName: string; lastName: string; company: string; address: string; tin: string;
  whatsapp: string; phone: string; email: string; notes: string;
};

const FONT_BASE = "https://cdn.jsdelivr.net/fontsource/fonts/roboto-condensed@latest/";
const LOGO = "https://do6wuyfmofuoh.cloudfront.net/static/images/earthbond_long_logo.png";

async function fetchB64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("font fetch failed");
  const buf = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

export async function buildOrderPdf(lines: { product: Product; qty: number }[], details: OrderDetails, ref: string) {
  const { jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  const M = 14;
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  let font = "helvetica";
  try {
    const [reg, bold] = await Promise.all([fetchB64(FONT_BASE + "latin-400-normal.ttf"), fetchB64(FONT_BASE + "latin-700-normal.ttf")]);
    doc.addFileToVFS("RobotoCondensed-Regular.ttf", reg);
    doc.addFont("RobotoCondensed-Regular.ttf", "RobotoCondensed", "normal");
    doc.addFileToVFS("RobotoCondensed-Bold.ttf", bold);
    doc.addFont("RobotoCondensed-Bold.ttf", "RobotoCondensed", "bold");
    font = "RobotoCondensed";
  } catch {
    font = "helvetica";
  }

  let y = M;
  try {
    const img = await loadImage(LOGO);
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext("2d")?.drawImage(img, 0, 0);
    const h = (40 * img.naturalHeight) / img.naturalWidth;
    doc.addImage(c.toDataURL("image/png"), "PNG", M, y, 40, h);
    y += h + 7;
  } catch {
    y += 4;
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  doc.setFont(font, "normal").setFontSize(10).setTextColor("#212529");
  doc.text(`Order ref: ${ref}`, W - M, M + 4, { align: "right" });
  doc.text(`Date: ${dateStr}`, W - M, M + 9, { align: "right" });

  doc.setFont(font, "bold").setFontSize(18).setTextColor("#101828");
  doc.text("Equipment order", M, y);
  y += 6;
  doc.setFont(font, "normal").setFontSize(10).setTextColor("#585858");
  doc.text("Earthbond Installer Network · November 2026 price list", M, y);
  y += 8;

  const rows: [string, string][] = [
    ["Name", `${details.firstName} ${details.lastName}`],
    ["Company", details.company],
    ["Delivery address", details.address],
    ["TIN", details.tin],
    ["WhatsApp", details.whatsapp],
    ["Phone", details.phone],
    ["Email", details.email],
  ];
  doc.setFontSize(10).setTextColor("#212529");
  for (const [label, val] of rows) {
    if (!val.trim()) continue;
    doc.setFont(font, "bold").text(`${label}:`, M, y);
    const wrapped = doc.splitTextToSize(val.trim(), W - 2 * M - 34) as string[];
    doc.setFont(font, "normal").text(wrapped, M + 34, y);
    y += 5 * wrapped.length;
  }
  if (rows.some(([, v]) => v.trim())) y += 2;

  const total = lines.reduce((s, l) => s + l.qty * l.product.priceNgn, 0);
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M, bottom: 24 },
    head: [["#", "Item", "Description", "Qty", "Unit price", "Amount"]],
    body: lines.map((l, i) => [
      String(i + 1),
      `${itemName(l.product)}\n${l.product.rating}`,
      l.product.description,
      String(l.qty),
      l.product.priceNgn ? formatNgnPdf(l.product.priceNgn) : "No price",
      formatNgnPdf(l.qty * l.product.priceNgn),
    ]),
    foot: [[{ content: "Total", colSpan: 5, styles: { halign: "right" } }, formatNgnPdf(total)]],
    styles: { font, fontSize: 9, textColor: "#212529", lineColor: "#E5E7EB", lineWidth: 0.2, cellPadding: 2 },
    headStyles: { fillColor: "#24966E", textColor: "#FFFFFF", fontStyle: "bold" },
    footStyles: { fillColor: "#F4FAF8", textColor: "#101828", fontStyle: "bold" },
    alternateRowStyles: { fillColor: "#F8FEFB" },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 42 },
      3: { halign: "center", cellWidth: 12 },
      4: { halign: "right", cellWidth: 28 },
      5: { halign: "right", cellWidth: 30 },
    },
    didParseCell: (d) => {
      if (d.section === "head" && (d.column.index === 4 || d.column.index === 5)) d.cell.styles.halign = "right";
      if (d.section === "head" && d.column.index === 3) d.cell.styles.halign = "center";
    },
    didDrawCell: (d) => {
      if (d.section === "body" && d.column.index === 1) {
        // Overdraw the rating line in muted grey.
        const lines2 = d.cell.text;
        if (lines2.length > 1) {
          const lh = 9 * 0.3528 * 1.15;
          const ty = d.cell.y + d.cell.padding("top") + lh * (lines2.length - 1) + lh * 0.8;
          doc.setFillColor(d.row.index % 2 ? "#F8FEFB" : "#FFFFFF");
          doc.rect(d.cell.x + 0.3, ty - lh * 0.85, d.cell.width - 0.6, lh, "F");
          doc.setFont(font, "normal").setFontSize(9).setTextColor("#6B7280");
          doc.text(lines2[lines2.length - 1] ?? "", d.cell.x + d.cell.padding("left"), ty);
        }
      }
    },
  });

  // @ts-expect-error lastAutoTable is added by the plugin
  let endY: number = doc.lastAutoTable?.finalY ?? y;
  if (details.notes.trim()) {
    endY += 8;
    if (endY > H - 40) {
      doc.addPage();
      endY = M + 4;
    }
    doc.setFont(font, "bold").setFontSize(10).setTextColor("#101828").text("Notes", M, endY);
    doc.setFont(font, "normal").setTextColor("#212529");
    doc.text(doc.splitTextToSize(details.notes.trim(), W - 2 * M), M, endY + 5);
  }

  const pages = doc.getNumberOfPages();
  const foot = "Prices are Earthbond installer prices in Nigerian Naira (NGN) from the November 2026 list and can change without notice. Confirm stock and final pricing with Earthbond before payment.";
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont(font, "normal").setFontSize(8).setTextColor("#6B7280");
    doc.text(doc.splitTextToSize(foot, W - 2 * M - 45), M, H - 14);
    doc.text(`${ref} · page ${i} of ${pages}`, W - M, H - 14, { align: "right" });
  }

  doc.save(`Earthbond order ${ref}.pdf`);
  return doc.output("datauristring").split(",")[1] ?? "";
}
