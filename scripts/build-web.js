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

const serviceWorker = `const CACHE = "duel-board-v2";
const APP_FILES = ["./", "./index.html", "./manifest.webmanifest", "./assets/app-icon.png", "./assets/duel-dashboard-bg.png"];
self.addEventListener("install", (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_FILES).then(() => self.skipWaiting()))));
self.addEventListener("activate", (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith("duel-board-") && key !== CACHE).map((key) => caches.delete(key))))));
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request)));
});
`;

fs.writeFileSync(path.join(output, "service-worker.js"), serviceWorker);
console.log(`Web build created at ${output}`);
