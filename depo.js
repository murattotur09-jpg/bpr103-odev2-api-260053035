import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const URUNLER_YOLU = path.join(__dirname, "urunler.json");
const SIPARISLER_YOLU = path.join(__dirname, "siparisler.json");

export async function urunleriOku() {
  const metin = await readFile(URUNLER_YOLU, "utf-8");
  return JSON.parse(metin);
}

export async function urunleriYaz(urunler) {
  await writeFile(URUNLER_YOLU, JSON.stringify(urunler, null, 2) + "\n", "utf-8");
}

export async function siparisleriOku() {
  const metin = await readFile(SIPARISLER_YOLU, "utf-8");
  return JSON.parse(metin);
}

export async function siparisleriYaz(siparisler) {
  await writeFile(SIPARISLER_YOLU, JSON.stringify(siparisler, null, 2) + "\n", "utf-8");
}
