const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "dist", "web");
const assetsOutput = path.join(output, "assets");

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(assetsOutput, { recursive: true });

const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const backgroundPath = path.join(root, "assets", "duel-dashboard-bg.png");
const backgroundData = fs.readFileSync(backgroundPath).toString("base64");
const standalone = index
  .replace(/\s*<link rel="manifest"[^>]*>/, "")
  .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, "")
  .replace(
    'url("assets/duel-dashboard-bg.png")',
    `url("data:image/png;base64,${backgroundData}")`
  );

fs.writeFileSync(path.join(output, "index.html"), index);
fs.writeFileSync(path.join(output, "Duel-Board-iPhone.html"), standalone);
fs.copyFileSync(backgroundPath, path.join(assetsOutput, "duel-dashboard-bg.png"));
fs.copyFileSync(
  path.join(root, "assets", "app-icon.png"),
  path.join(assetsOutput, "app-icon.png")
);

const manifest = {
  name: "Duel Board - Yu-Gi-Oh! Tools",
  short_name: "Duel Board",
  description: "Local-first deck tracking, opening-hand math, matchup notes, and tools.",
  start_url: "./index.html",
  scope: "./",
  display: "standalone",
  background_color: "#050913",
  theme_color: "#050913",
  icons: [
    { src: "assets/app-icon.png", sizes: "any", type: "image/png", purpose: "any maskable" }
  ]
};

fs.writeFileSync(
  path.join(output, "manifest.webmanifest"),
  `${JSON.stringify(manifest, null, 2)}\n`
);

const serviceWorker = `const CACHE = "duel-board-v3";
const ASSETS = ["./assets/app-icon.png", "./assets/duel-dashboard-bg.png"]
  .map(path => new URL(path, self.registration.scope).href);

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("duel-board-") && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Let the browser follow hosting and sign-in redirects on launch.
  if (request.mode === "navigate" || request.method !== "GET" || !ASSETS.includes(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(request);
    if (cached && !cached.redirected) return cached;
    const response = await fetch(request);
    if (response.ok && !response.redirected) await cache.put(request, response.clone());
    return response;
  })());
});
`;

fs.writeFileSync(path.join(output, "service-worker.js"), serviceWorker);
console.log(`Web build created at ${output}`);
