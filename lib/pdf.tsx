import "server-only";
import path from "node:path";
import { Document, Font, G, Circle, Page, Path, renderToBuffer, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { aiAsked, aiNamed, BIZ_FIELDS, engines, rankText, rankTone, topThree } from "./audit";
import { DELIVERABLES, TERMS } from "./playbook";
import { money, niceDate } from "./format";
import type { Audit, Proposal, Rank, ReportData } from "./types";
const font = (f: string) => path.join(process.cwd(), "assets/fonts", f);
Font.register({ family: "Sign", src: font("overpass-latin-800-normal.woff") });
Font.register({ family: "Sans", fonts: [{ src: font("public-sans-latin-400-normal.woff") }, { src: font("public-sans-latin-700-normal.woff"), fontWeight: 700 }] });
Font.registerHyphenationCallback((w) => [w]);
const C = { sign: "#00603c", ink: "#13231b", soft: "#51635a", line: "#d5dfd8", top: "#087f45", mid: "#f3b61f", low: "#c4351f" };
const s = StyleSheet.create({
  page: { fontFamily: "Sans", fontSize: 10.500, color: C.ink, paddingTop: 44, paddingBottom: 56, paddingHorizontal: 46, lineHeight: 1.45 },
  h1: { fontFamily: "Sign", fontSize: 26, lineHeight: 1.12, marginBottom: 8 }, h2: { fontFamily: "Sign", fontSize: 16, lineHeight: 1.2, marginTop: 20, marginBottom: 7 },
  b: { fontWeight: 700 }, soft: { color: C.soft }, row: { flexDirection: "row" }, foot: { position: "absolute", left: 46, right: 46, top: 752, fontSize: 8.500, color: C.soft, flexDirection: "row", justifyContent: "space-between" },
});
/** The PDF fonts hold Latin letters only, so anything else is dropped rather than printed as boxes. */
const T = (x: string | number | undefined | null) => String(x ?? "").normalize("NFC").replace(/[^\u0009\u000A\u0020-\u007E\u00A0-\u00FF\u0131\u0152\u0153\u2013\u2014\u2018\u2019\u201A\u201C\u201D\u201E\u2022\u2026\u20AC]/g, "");
function Grid({ ranks, size, w = 236 }: { ranks: Rank[]; size: number; w?: number }) {
  const at = (i: number) => 24 + (i * (w - 48)) / (size - 1), r = Math.min(13, (w - 48) / (size - 1) / 2 - 1.500);
  return <View style={{ width: w, height: w, position: "relative", backgroundColor: "#eff3ec", borderRadius: 6 }}>
    <Svg width={w} height={w}>{[0.42, 0.28, 0.14].map((k) => <Circle key={k} cx={w / 2} cy={w / 2} r={w * k} fill="none" stroke="#cbd8cd" strokeWidth={0.8} />)}<Path d={`M${w / 2} 6V${w - 6}M6 ${w / 2}H${w - 6}`} stroke="#d9e3da" strokeWidth={0.8} />
      <G>{ranks.map((v, i) => { const t = rankTone(v); return <Circle key={i} cx={at(i % size)} cy={at(Math.floor(i / size))} r={r} fill={t === "none" ? "#ffffff" : C[t]} stroke={t === "none" ? "#9fb0a5" : "#ffffff"} strokeWidth={1} />; })}</G></Svg>
    {ranks.map((v, i) => <Text key={i} style={{ position: "absolute", left: at(i % size) - 15, top: at(Math.floor(i / size)) - r * 0.62, width: 30, textAlign: "center", fontFamily: "Sign", fontSize: r * (rankText(v).length > 2 ? 0.78 : 1), lineHeight: 1.2, color: rankTone(v) === "mid" ? C.ink : "#fff" }}>{rankText(v)}</Text>)}
  </View>;
}
const Foot = ({ agency, address }: { agency: string; address: string }) => <View style={s.foot} fixed><Text>{T([agency, address.replace(/\s*\n\s*/g, ", ")].filter(Boolean).join(", "))}</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} /></View>;
type Who = { agency_name: string; postal_address: string; email: string };
const Key = () => <Text style={[s.soft, { fontSize: 9, marginTop: 6 }]}>Green: top three. Yellow: 4 to 10. Red: 11 or lower. White: not checked.</Text>;
const Numbered = ({ items }: { items: string[] }) => <>{items.map((d, i) => <View key={i} style={[s.row, { marginBottom: 5 }]} wrap={false}><Text style={{ width: 20, fontFamily: "Sign", color: C.sign }}>{i + 1}</Text><Text style={{ flex: 1 }}>{T(d)}</Text></View>)}</>;

export function auditPdf(a: Audit, who: Who) {
  const n = a.size * a.size, biz = a.biz.map((b, i) => ({ b, i })).filter((x) => x.b.name), fields = BIZ_FIELDS.filter(([k]) => biz.some((x) => x.b[k])), col = { flex: 1, paddingRight: 8 };
  return renderToBuffer(<Document title={T(`${a.biz[0].name} audit`)} author={who.agency_name}><Page size="LETTER" style={s.page}><Foot agency={who.agency_name} address={who.postal_address} />
    <Text style={s.h1}>{T(`Where ${a.biz[0].name} shows up`)}</Text><Text>{T(`Google Maps search for “${a.keyword}” from ${n} places${a.area ? ` around ${a.area}` : ""}, checked on ${niceDate(a.checkedOn)}. ${a.radius} miles from the centre to each side.`)}</Text>
    <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-end", marginTop: 16 }]}>{biz.map(({ b, i }) => <View key={i} wrap={false} style={{ width: biz.length > 2 ? 163 : 248 }}><Text style={{ fontFamily: "Sign", fontSize: 13, lineHeight: 1.25 }}>{T(b.name)}</Text><Text style={{ marginBottom: 5 }}>Top three at {topThree(b.ranks)} of {n} points</Text><Grid ranks={b.ranks} size={a.size} w={biz.length > 2 ? 163 : 248} /></View>)}</View><Key />
    <View wrap={false}><Text style={s.h2}>The three biggest gaps</Text>{a.gaps.filter((g) => g.title).map((g, i) => <View key={i} style={[s.row, { marginBottom: 8 }]}><Text style={{ width: 24, fontFamily: "Sign", fontSize: 17, color: C.low, lineHeight: 1.2 }}>{i + 1}</Text><View style={{ flex: 1 }}><Text style={s.b}>{T(g.title)}</Text><Text>{T(g.evidence)}</Text></View></View>)}</View>
    {aiAsked(a) > 0 && <><View wrap={false}><Text style={s.h2}>What AI tools say</Text><Text>We asked {aiAsked(a)} questions in {engines(a)}. Answers can change from day to day.</Text><View style={[s.row, { marginTop: 8, gap: 10 }]}>{biz.map(({ b, i }) => <View key={i} style={{ flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 5, padding: 9 }}><Text style={{ fontFamily: "Sign", fontSize: 19, lineHeight: 1.2 }}>{aiNamed(a, i)} of {aiAsked(a)}</Text><Text>{T(b.name)}</Text></View>)}</View></View>
      <View style={{ marginTop: 10 }}>{a.ai.filter((q) => q.question).map((q, i) => <View key={i} wrap={false} style={{ borderTopWidth: 1, borderColor: C.line, paddingVertical: 5 }}><Text>{T(q.question)}</Text><Text style={[s.soft, { fontSize: 9 }]}>{T(`${q.engine} named: ${biz.filter((x) => q.named[x.i]).map((x) => x.b.name).join(", ") || "none of these businesses"}${q.sources ? `. Websites used: ${q.sources}` : ""}`)}</Text></View>)}</View></>}
    {fields.length > 0 && <><Text style={s.h2} minPresenceAhead={80}>Side by side</Text><View style={[s.row, s.b, { paddingBottom: 4 }]}><Text style={col}> </Text>{biz.map((x) => <Text key={x.i} style={col}>{T(x.b.name)}</Text>)}</View>{fields.map(([k, t]) => <View key={k} wrap={false} style={[s.row, { borderTopWidth: 1, borderColor: C.line, paddingVertical: 4 }]}><Text style={[col, s.b]}>{t}</Text>{biz.map((x) => <Text key={x.i} style={col}>{T(x.b[k]) || "Not checked"}</Text>)}</View>)}</>}
    </Page></Document>);
}
export type ProposalInfo = { business: string; contact: string; p: Proposal; gaps: Audit["gaps"]; price: number; deposit: number; split: boolean };
export const firstPayment = (x: Pick<ProposalInfo, "price" | "deposit" | "split">) => (x.split
  ? [["Before work starts", money(x.deposit)], ["When the first-month checklist is delivered, by day 30", money(x.price - x.deposit)], ["Every month after, in advance", money(x.price)]]
  : [["Before work starts", money(x.price)], ["Every month after, in advance", money(x.price)]]);
export function proposalPdf(x: ProposalInfo, who: Who) {
  const h = [s.h2, { marginTop: 11, marginBottom: 4, fontSize: 13 }], gaps = x.gaps.filter((g) => g.title);
  return renderToBuffer(<Document title={T(`Proposal for ${x.business}`)} author={who.agency_name}><Page size="LETTER" style={[s.page, { fontSize: 9.500, paddingTop: 36, lineHeight: 1.36 }]}><Foot agency={who.agency_name} address={who.postal_address} />
    <Text style={[s.soft, { marginBottom: 3 }]}>{T(`Proposal for ${x.business}`)}</Text><Text style={[s.h1, { fontSize: 22 }]}>Local & AI Search Growth Program</Text>
    {x.p.goal ? <Text>{T(x.p.goal)}</Text> : null}{gaps.length > 0 && <><Text style={h}>What we found</Text>{gaps.map((g, i) => <Text key={i} style={{ marginBottom: 3 }}><Text style={s.b}>{T(g.title)}. </Text>{T(g.evidence)}</Text>)}</>}
    {x.p.plan ? <><Text style={h}>Where we start</Text><Text>{T(x.p.plan)}</Text></> : null}
    <Text style={h}>What we deliver in the first 30 days</Text><Numbered items={DELIVERABLES} />
    <View wrap={false}><Text style={h}>Price</Text>{firstPayment(x).map(([t, m]) => <View key={t} style={[s.row, { borderTopWidth: 1, borderColor: C.line, paddingVertical: 4, justifyContent: "space-between" }]}><Text>{t}</Text><Text style={s.b}>{m}</Text></View>)}<Text style={[s.soft, { marginTop: 3 }]}>Any ad spend goes from you directly to Google.</Text></View>
    <View wrap={false}><Text style={h}>Good to know</Text>{TERMS.map((t) => <Text key={t} style={{ marginBottom: 3 }}>{t}</Text>)}<Text>The 30 days start once the payment and the access to your Google profile have both arrived. A signed agreement comes before any work.</Text></View>
    </Page></Document>);
}
export type ReportInfo = { title: string; business: string; before: Audit; d: ReportData };
export const reportNumbers = ({ before, d }: ReportInfo): [string, string, string][] => { const n = before.size * before.size; return ([
  ["Points in the top three", `${topThree(d.ranks)} of ${n}`, `${topThree(before.biz[0].ranks)} of ${n} before`],
  ["AI answers that name you", d.aiNamed && `${d.aiNamed} of ${d.aiAsked || aiAsked(before)}`, `${aiNamed(before, 0)} of ${aiAsked(before)} before`],
  ["New reviews", d.newReviews, ""], ["Calls and direction requests", [d.calls && `${d.calls} calls`, d.directions && `${d.directions} directions`].filter(Boolean).join(", "), "From your Google profile"], ["New customers from Google", d.customers, "As you told us"],
] as [string, string, string][]).filter((x) => x[1]); };
export function reportPdf(x: ReportInfo, who: Who) {
  const { before: a, d } = x, n = a.size * a.size;
  return renderToBuffer(<Document title={T(`${x.business}, ${x.title}`)} author={who.agency_name}><Page size="LETTER" style={s.page}><Foot agency={who.agency_name} address={who.postal_address} /><Text style={s.soft}>{T(x.title)}</Text><Text style={s.h1}>{T(x.business)}</Text><Text>{T(`Google Maps search for “${a.keyword}” from the same ${n} places both times.`)}</Text>
    <View style={[s.row, { gap: 20, marginTop: 14 }]}>{[["Before", a.checkedOn, a.biz[0].ranks], ["Now", d.checkedOn, d.ranks]].map(([t, on, r]) => <View key={t as string}><Text style={{ fontFamily: "Sign", fontSize: 13 }}>{t as string}, {niceDate(on as string)}</Text><Text style={{ marginBottom: 5 }}>Top three at {topThree(r as Rank[])} of {n}</Text><Grid ranks={r as Rank[]} size={a.size} w={248} /></View>)}</View><Key />
    <Text style={s.h2}>This month’s numbers</Text>{reportNumbers(x).map(([t, v, h]) => <View key={t} style={[s.row, { borderTopWidth: 1, borderColor: C.line, paddingVertical: 6 }]}><Text style={{ flex: 1.4 }}>{t}</Text><Text style={[s.b, { flex: 1.2 }]}>{T(v)}</Text><Text style={[s.soft, { flex: 1 }]}>{h}</Text></View>)}
    {d.work ? <><Text style={s.h2} minPresenceAhead={40}>What we did</Text><Text>{T(d.work)}</Text></> : null}{d.next ? <><Text style={s.h2} minPresenceAhead={40}>What comes next</Text><Text>{T(d.next)}</Text></> : null}</Page></Document>);
}
export const pdfResponse = (b: Buffer, name: string) => new Response(new Uint8Array(b), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name.normalize("NFKD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-") || "onepad"}.pdf"`, "Cache-Control": "private, no-store" } });
