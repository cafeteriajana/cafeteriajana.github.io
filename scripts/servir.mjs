// Sirve la carta en la red local para verla en el móvil (misma wifi). Uso: npm run servir [-- --puerto 8080] [-- --estilos]
// --estilos añade la prueba de estilos de foto (capturas/estilos/) en /estilos/.
import os from "node:os";
import { crearServidor } from "./servidor.mjs";

const i = process.argv.indexOf("--puerto");
const puerto = i >= 0 ? Number(process.argv[i + 1]) : 8080;
const estilos = process.argv.includes("--estilos");
crearServidor({ estilos }).listen(puerto, "0.0.0.0", () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((n) => n && n.family === "IPv4" && !n.internal).map((n) => n.address);
  console.log(`En este ordenador: http://localhost:${puerto}/jana-carta/`);
  for (const ip of ips) console.log(`En el móvil (misma wifi): http://${ip}:${puerto}/jana-carta/` + (estilos ? `  ·  prueba de estilos: http://${ip}:${puerto}/estilos/` : ""));
  console.log("Ctrl+C para parar.");
});
