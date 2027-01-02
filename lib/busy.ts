"use client";
/** Shows that something is happening: a thin bar at the top of the screen, and a spinner on whatever was pressed. */
let count = 0, last: Element | null = null;
const note = (e: Element | null) => { last = e; setTimeout(() => { if (last === e) last = null; }); };
if (typeof document !== "undefined") {
  document.addEventListener("click", (e) => note((e.target as Element).closest?.("button, a[href]") ?? null), true);
  document.addEventListener("submit", (e) => note(e.submitter), true);
  document.addEventListener("change", (e) => { const t = e.target as HTMLInputElement; note(t.type === "file" ? t.closest("label.btn") ?? t : t); }, true);
}
/** What the person pressed to start this. Only known inside the same click. */
export const pressed = () => last;
/** Shows the signs until the function it returns is called. */
export function hold(el: Element | null = pressed()) {
  const root = document.documentElement; let on = true; count++; root.dataset.busy = ""; el?.setAttribute("data-load", "");
  return () => { if (!on) return; on = false; if (--count === 0) delete root.dataset.busy; el?.removeAttribute("data-load"); };
}
/** Downloads a file and waits for it, so the button can show it is being made. If it can't be made, its page says why. */
export async function getFile(url: string) {
  const r = await fetch(url), name = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1];
  if (!r.ok || !name) { window.location.assign(url); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
