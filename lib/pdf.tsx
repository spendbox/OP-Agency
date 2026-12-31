import "server-only";
import path from "node:path";
import { Document, Font, Link, Page, Path, renderToBuffer, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import { agreementParts, firstPayment, NOT_PRINTABLE, type AgreementInfo } from "./agreement";
import { DELIVERABLES, TERMS } from "./playbook";
import { money, niceDate, safeUrl } from "./format";
import type { Gap, Proposal, ReportData } from "./types";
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
const T = (x: string | number | undefined | null) => String(x ?? "").normalize("NFC").replace(NOT_PRINTABLE, "");
const Foot = ({ agency, address }: { agency: string; address: string }) => <View style={s.foot} fixed><Text>{T([agency, address.replace(/\s*\n\s*/g, ", ")].filter(Boolean).join(", "))}</Text><Text render={({ pageNumber, totalPages }) => `${pageNumber} of ${totalPages}`} /></View>;
type Who = { agency_name: string; postal_address: string; email: string };
const Numbered = ({ items }: { items: string[] }) => <>{items.map((d, i) => <View key={i} style={[s.row, { marginBottom: 5 }]} wrap={false}><Text style={{ width: 20, fontFamily: "Sign", color: C.sign }}>{i + 1}</Text><Text style={{ flex: 1 }}>{T(d)}</Text></View>)}</>;

export type ProposalInfo = { business: string; contact: string; p: Proposal; gaps: Gap[]; price: number; deposit: number; split: boolean };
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
/** The same text as the preview on the Agreement page. */
export function agreementPdf(x: AgreementInfo) {
  const p = agreementParts(x), H = ({ children }: { children: string }) => <Text style={[s.h2, { marginTop: 13, marginBottom: 4, fontSize: 13 }]} minPresenceAhead={36}>{children}</Text>;
  const Sign = ({ who, name, title, path: d }: { who: string; name: string; title: string; path?: string }) => <View style={{ flex: 1 }}><Text style={s.b}>{who}</Text>
    <View style={{ height: 62, justifyContent: "flex-end", borderBottomWidth: 1, borderColor: C.ink }}>{d ? <Svg viewBox="0 0 320 110" style={{ width: 168, height: 58 }}><Path d={d} stroke="#14306b" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg> : null}</View>
    <Text style={[s.b, { marginTop: 4 }]}>{T(name) || " "}</Text><Text style={s.soft}>{T(title)}</Text><Text style={{ marginTop: 6 }}>Date: {d ? niceDate(p.date) : "____________________"}</Text></View>;
  return renderToBuffer(<Document title={T(`Agreement with ${p.sides[1][1]}`)} author={x.s.agency_name}><Page size="LETTER" style={[s.page, { fontSize: 10, paddingTop: 40, lineHeight: 1.4 }]}><Foot agency={x.s.agency_name} address={x.s.postal_address} />
    <Text style={[s.soft, { marginBottom: 3 }]}>{niceDate(p.date)}</Text><Text style={[s.h1, { fontSize: 24, marginBottom: 2 }]}>{p.title}</Text><Text>{p.program}</Text>
    <View style={[s.row, { marginTop: 12, gap: 24 }]}>{p.sides.map(([who, name, where]) => <View key={who} style={{ flex: 1, borderTopWidth: 2, borderColor: C.sign, paddingTop: 5 }}><Text style={s.soft}>{who}</Text><Text style={s.b}>{T(name)}</Text>{where ? <Text>{T(where)}</Text> : null}</View>)}</View>
    <H>What we deliver in the first 30 days</H><Numbered items={p.first} /><H>What we deliver every month after</H><Numbered items={p.after} />
    <View wrap={false}><H>Price</H>{p.payments.map(([t, m]) => <View key={t} style={[s.row, { borderTopWidth: 1, borderColor: C.line, paddingVertical: 4, justifyContent: "space-between" }]}><Text>{t}</Text><Text style={s.b}>{m}</Text></View>)}</View>
    <View wrap={false}><H>Where to pay</H>{p.account.map((t, i) => <Text key={i}>{T(t)}</Text>)}</View>
    <H>What we both agree</H><Numbered items={p.terms} /><View wrap={false}><H>How it ends</H>{p.ending.map((t, i) => <Text key={i} style={{ marginBottom: 3 }}>{T(t)}</Text>)}</View>
    <View wrap={false}><H>Signatures</H><Text style={{ marginBottom: 8 }}>By signing, both sides accept this agreement.</Text><View style={[s.row, { gap: 32 }]}><Sign who="For us" {...p.ours} /><Sign who="For the client" {...p.theirs} /></View></View></Page></Document>);
}
export type ReportInfo = { title: string; business: string; d: ReportData };
export const reportNumbers = ({ d }: ReportInfo): [string, string, string][] => ([
  ["Map points where you’re in the top three", d.mapNow && (d.mapPoints ? `${d.mapNow} of ${d.mapPoints}` : d.mapNow), d.mapBefore && `${d.mapBefore} before`],
  ["AI answers that name you", d.aiNamed && (d.aiAsked ? `${d.aiNamed} of ${d.aiAsked}` : d.aiNamed), d.aiBefore && `${d.aiBefore} before`],
  ["New reviews", d.newReviews, ""], ["Calls and direction requests", [d.calls && `${d.calls} calls`, d.directions && `${d.directions} directions`].filter(Boolean).join(", "), "From your Google profile"], ["New customers from Google", d.customers, "As you told us"],
] as [string, string, string][]).filter((x) => x[1]);
export function reportPdf(x: ReportInfo, who: Who) {
  const { d } = x;
  return renderToBuffer(<Document title={T(`${x.business}, ${x.title}`)} author={who.agency_name}><Page size="LETTER" style={s.page}><Foot agency={who.agency_name} address={who.postal_address} /><Text style={s.soft}>{T(x.title)}</Text><Text style={s.h1}>{T(x.business)}</Text>{d.checkedOn ? <Text>Checked on {niceDate(d.checkedOn)}, from the same places on the map as before.</Text> : null}
    <Text style={s.h2}>This month’s numbers</Text>{reportNumbers(x).map(([t, v, h]) => <View key={t} style={[s.row, { borderTopWidth: 1, borderColor: C.line, paddingVertical: 6 }]}><Text style={{ flex: 1.4 }}>{t}</Text><Text style={[s.b, { flex: 1.2 }]}>{T(v)}</Text><Text style={[s.soft, { flex: 1 }]}>{h}</Text></View>)}
    {safeUrl(d.url) ? <Text style={{ marginTop: 10 }}>The map: <Link src={safeUrl(d.url)}>{T(safeUrl(d.url))}</Link></Text> : null}
    {d.work ? <><Text style={s.h2} minPresenceAhead={40}>What we did</Text><Text>{T(d.work)}</Text></> : null}{d.next ? <><Text style={s.h2} minPresenceAhead={40}>What comes next</Text><Text>{T(d.next)}</Text></> : null}</Page></Document>);
}
export const pdfResponse = (b: Buffer, name: string) => new Response(new Uint8Array(b), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name.normalize("NFKD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-") || "onepad"}.pdf"`, "Cache-Control": "private, no-store" } });
