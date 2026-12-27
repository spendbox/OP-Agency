import { publicNiches } from "@/lib/site";
export const revalidate = 300;
export default async function sitemap() { return ["", "/about", "/contact", "/privacy", "/terms", ...(await publicNiches()).map((n) => "/" + n.slug)].map((p) => ({ url: "https://onepad.site" + p })); }
