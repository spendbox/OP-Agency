import type { Metadata, Viewport } from "next";
import "@fontsource-variable/overpass/wght.css";
import "@fontsource-variable/public-sans/wght.css";
import "./globals.css";
export const metadata: Metadata = { metadataBase: new URL("https://onepad.site"), title: { default: "Onepad: get found on Google Maps and in AI answers", template: "%s | Onepad" }, description: "We help local businesses get found when people nearby search on Google, on Google Maps and on AI tools like ChatGPT." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#00603c" };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en-US"><body>{children}</body></html>; }
