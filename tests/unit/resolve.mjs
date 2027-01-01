// Lets the tests load the app's TypeScript files directly.
export async function resolve(s, c, next) { if (s === "server-only") return { url: "data:text/javascript,", shortCircuit: true }; if (s.startsWith("./") && !/\.\w+$/.test(s)) return next(s + ".ts", c); return next(s, c); }
