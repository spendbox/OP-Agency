// Opens an uploaded list, Excel or CSV, and gives back plain rows. Runs in the browser, so a big file never has to be sent.
import { strFromU8, unzipSync } from "fflate";
import { parseCsv } from "./csv";
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const plain = (s: string) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (x, h, d, n) => { const c = h ? parseInt(h, 16) : d ? Number(d) : 0; return c ? (c < 0x110000 ? String.fromCodePoint(c) : "") : NAMED[n] ?? x; }).replace(/_x([0-9a-f]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
/** All the text inside one cell, without the phonetic notes some files carry. */
const texts = (xml: string) => [...xml.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, "").matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => plain(m[1])).join("");
const column = (ref: string) => [...ref].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
export class SheetError extends Error {}
function readXlsx(bytes: Uint8Array): string[][][] {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes, { filter: (f) => /^xl\/(sharedStrings|workbook|worksheets\/[^/]+|_rels\/workbook\.xml)\.(xml|rels)$/.test(f.name) && f.originalSize < 150_000_000 }); } catch { throw new SheetError("This file is damaged or locked with a password. Download it again, then try once more."); }
  const get = (n: string) => (files[n] ? strFromU8(files[n]) : ""), words = [...get("xl/sharedStrings.xml").matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => texts(m[1]));
  const rel = Object.fromEntries([...get("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g)].map(([t]) => [t.match(/\bId="([^"]*)"/)?.[1], t.match(/\bTarget="([^"]*)"/)?.[1]?.replace(/^\/?(xl\/)?/, "xl/")]));
  const named = [...get("xl/workbook.xml").matchAll(/<(?:\w+:)?sheet\b[^>]*>/g)].map(([t]) => rel[t.match(/\br:id="([^"]*)"/)?.[1] ?? ""]).filter((x): x is string => !!x && x in files);
  const sheets = named.length ? named : Object.keys(files).filter((n) => n.startsWith("xl/worksheets/")).sort();
  if (!sheets.length) throw new SheetError("This isn’t an Excel list. Download it from Outscraper as Excel or CSV.");
  return sheets.map((n) => {
    const rows: string[][] = [];
    for (const [, body] of get(n).matchAll(/<(?:\w+:)?row\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
      const row: string[] = []; let at = 0;
      for (const [, attrs, inner = ""] of (body ?? "").matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
        const ref = attrs.match(/\br="([A-Z]+)\d+"/)?.[1], type = attrs.match(/\bt="(\w+)"/)?.[1]; if (ref) at = column(ref); if (at > 2000) break;
        const v = inner.match(/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1] ?? "";
        row[at++] = (type === "s" ? words[Number(v)] ?? "" : type === "inlineStr" ? texts(inner) : type === "e" ? "" : type === "b" ? (v === "1" ? "TRUE" : "FALSE") : type === "str" ? plain(v) : /e\+?\d+$/i.test(v) ? String(BigInt(Math.round(Number(v)) || 0)) : plain(v)).trim();
      }
      const full = Array.from(row, (c) => c ?? ""); if (full.some(Boolean)) rows.push(full);
    }
    return rows;
  }).filter((r) => r.length);
}
/** One list of rows for each sheet in the file. A CSV has one. */
export function readSheet(bytes: Uint8Array): string[][][] {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return readXlsx(bytes);
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new SheetError("This is an old Excel file, or one with a password. Open it, save it as .xlsx or CSV, then try again.");
  if (bytes[0] === 0x25 && bytes[1] === 0x50) throw new SheetError("This is a PDF. Download the list from Outscraper as Excel or CSV.");
  const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe; let t: string;
  try { t = new TextDecoder(utf16 ? "utf-16le" : "utf-8", { fatal: !utf16 }).decode(bytes); } catch { t = new TextDecoder("windows-1252").decode(bytes); }
  if (/^\s*[[{<]/.test(t) || t.includes("\0")) throw new SheetError("This isn’t an Excel or CSV list. Download it from Outscraper as Excel or CSV.");
  return [parseCsv(t)];
}
