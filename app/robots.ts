export default function robots() { return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/welcome", "/r/"] }, sitemap: "https://onepad.site/sitemap.xml" }; }
