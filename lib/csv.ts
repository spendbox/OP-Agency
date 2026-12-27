/** Quotes every cell, and stops a cell starting with = + - @ from running as a formula in a spreadsheet. */
export const csvCell = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
export const toCsv = (rows: string[][]) => "\uFEFF" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ""), first = t.split(/\r?\n/)[0] ?? "", sep = first.includes("\t") ? "\t" : first.includes(",") ? "," : first.includes(";") ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}
const COLS: Record<string, RegExp> = {
  business: /^(business|business name|company|company name|name|title)$/i, contact: /^(contact|contact name|first name|owner|full name)$/i,
  email: /^(email|e-mail|email address)$/i, phone: /^(phone|phone number|telephone|tel)$/i, website: /^(website|site|url|web)$/i, city: /^(city|town|area|location)$/i,
};
/** Turns pasted rows into leads. With no header row, the order is business, city, phone, email, website, contact. */
export function rowsToLeads(rows: string[][]) {
  if (!rows.length) return [];
  const map: Record<string, number> = {};
  rows[0].forEach((h, i) => { for (const k in COLS) if (COLS[k].test(h) && !(k in map)) map[k] = i; });
  const header = "business" in map, order = ["business", "city", "phone", "email", "website", "contact"];
  if (!header) order.forEach((k, i) => (map[k] = i));
  return (header ? rows.slice(1) : rows).map((r) => Object.fromEntries(order.map((k) => [k, (map[k] === undefined ? "" : r[map[k]] ?? "").slice(0, 160)]))).filter((l) => l.business) as
    { business: string; city: string; phone: string; email: string; website: string; contact: string }[];
}
