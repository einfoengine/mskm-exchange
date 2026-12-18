// MapLibre runs its map engine in a Web Worker. Bundlers can't resolve that file on their own,
// so it is copied into /public and the map points to it (see components/ShopMap.tsx).
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs");
const outDir = join(root, "public/vendor");
if (existsSync(src)) {
  mkdirSync(outDir, { recursive: true });
  copyFileSync(src, join(outDir, "maplibre-gl-worker.js"));
  console.log("Copied MapLibre worker to public/vendor/");
}
