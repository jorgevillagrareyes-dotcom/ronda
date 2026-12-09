// Genera src/datos/laficha.json: el índice de resúmenes de laficha que Ronda enlaza
// desde los problemas del paciente. Lee el repositorio de laficha clonado en disco.
//
//   node scripts/indice-laficha.mjs [ruta-a-laficha]
//
// Por omisión busca ~/Desktop/Proyectos/laficha. Solo guarda título, ruta, especialidad
// y etiquetas: Ronda no copia contenido clínico de laficha, solo enlaza.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, sep } from "node:path";

const raiz = process.argv[2] ?? join(homedir(), "Desktop", "Proyectos", "laficha");
const docs = join(raiz, "docs");
const base = "https://jorgevillagrareyes-dotcom.github.io/laficha/";

// Carpetas que no son resúmenes clínicos de patologías.
const excluidas = new Set(["acerca", "assets", "javascripts", "stylesheets", "temario", "urgencias", "ges", "medicina-interna"]);

function recorrer(dir) {
  const salida = [];
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) {
      if (!excluidas.has(nombre)) salida.push(...recorrer(ruta));
    } else if (nombre.endsWith(".md") && nombre !== "index.md") {
      salida.push(ruta);
    }
  }
  return salida;
}

function leer(ruta) {
  const texto = readFileSync(ruta, "utf8");
  const titulo = texto.match(/^# (.+)$/m)?.[1]?.trim();
  if (!titulo) return null;
  const etiquetas = [];
  const frente = texto.match(/^---\n([\s\S]*?)\n---/);
  if (frente) for (const m of frente[1].matchAll(/^\s+- (.+)$/gm)) etiquetas.push(m[1].trim());
  const rel = relative(docs, ruta).split(sep).join("/");
  const carpeta = rel.includes("/") ? rel.split("/")[0] : "";
  return { t: titulo, u: rel.replace(/\.md$/, ".html"), e: carpeta, g: etiquetas };
}

const paginas = recorrer(docs)
  .filter((ruta) => relative(docs, ruta).includes(sep)) // solo páginas dentro de una especialidad
  .map(leer)
  .filter(Boolean)
  .sort((a, b) => a.t.localeCompare(b.t, "es"));

const destino = new URL("../src/datos/laficha.json", import.meta.url);
writeFileSync(destino, JSON.stringify({ base, generado: new Date().toISOString().slice(0, 10), paginas }) + "\n");
console.log(`laficha: ${paginas.length} páginas indexadas`);
