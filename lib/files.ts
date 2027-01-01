import "server-only";
import { staff } from "./auth";
import { must, uuid } from "./data";
import type { FileKind, LeadFile } from "./types";
// PDFs and reports for one lead. They sit in the database behind the same staff-only rule as the lead itself.
export const MAX_FILE = 3.5 * 1024 * 1024, MAX_SCANS = 4;
const COLS = "id,lead_id,kind,name,type,size,created_at";
export async function getFiles(lead: string, kinds?: FileKind[]) { const { db } = await staff(); let q = db.from("lead_files").select(COLS).eq("lead_id", uuid(lead)); if (kinds) q = q.in("kind", kinds); return must(await q.order("created_at")) as LeadFile[]; }
/** With the file itself, as base64. */
export async function loadFiles(lead: string, kinds: FileKind[]) { const { db } = await staff(); return must(await db.from("lead_files").select(`${COLS},data`).eq("lead_id", uuid(lead)).in("kind", kinds).order("created_at")) as unknown as (LeadFile & { data: string })[]; }
/** What the file really is, from its first bytes. A name can lie. */
export function fileType(name: string, b: Buffer): LeadFile["type"] | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "image/jpeg";
  return /\.csv$/i.test(name) && !b.subarray(0, 4000).includes(0) ? "text/csv" : null;
}
