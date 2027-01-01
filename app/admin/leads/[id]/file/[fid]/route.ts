import { staff } from "@/lib/auth";
import { uuid } from "@/lib/data";
/** Opens one saved file. Only signed-in staff get past staff() and the database rule. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string; fid: string }> }) {
  const { id, fid } = await params, { db } = await staff(), { data: f } = await db.from("lead_files").select("name,type,data").eq("id", uuid(fid)).eq("lead_id", uuid(id)).maybeSingle();
  if (!f) return new Response("This file is no longer here.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(new Uint8Array(Buffer.from(f.data, "base64")), { headers: { "Content-Type": f.type, "Content-Disposition": `${f.type === "text/csv" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.name)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
