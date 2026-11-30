// Genera img/qr.svg con la URL de CARTA.config.url. Uso: npm run qr
import fs from "node:fs";
import path from "node:path";
import QRCode from "qrcode";
import { cargar, raiz } from "./cargar-carta.mjs";

const { CARTA } = cargar();
const url = CARTA.config.url;
if (!/^https:\/\//.test(url)) {
  console.error(`config.url no es una URL https: ${url}`);
  process.exit(1);
}
// Colores leídos de css/styles.css para no duplicarlos.
const css = fs.readFileSync(path.join(raiz, "css/styles.css"), "utf8");
const color = (v) => (css.match(new RegExp(`--${v}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
const dark = color("chocolate"), light = color("papel");
if (!dark || !light) { console.error("No encuentro --chocolate o --papel en css/styles.css"); process.exit(1); }

const svg = await QRCode.toString(url, {
  type: "svg",
  errorCorrectionLevel: "M",
  margin: 2,
  color: { dark, light }
});
fs.writeFileSync(path.join(raiz, "img/qr.svg"), svg);
console.log(`img/qr.svg generado para ${url}`);
if (url.includes("TU_USUARIO")) {
  console.warn("AVISO: la URL todavía lleva TU_USUARIO. Cambia config.url en data/carta.js y vuelve a ejecutar npm run qr antes de imprimir.");
}
