// Búsqueda en el índice de laficha. Ronda no copia contenido clínico: solo enlaza al
// resumen vigente en laficha, que es donde se mantiene y revisa.

import indice from "../datos/laficha.json";

export interface PaginaLaficha {
  titulo: string;
  url: string;
  especialidad: string;
}

interface Crudo {
  t: string;
  u: string;
  e: string;
  g: string[];
}

const NOMBRES: Record<string, string> = {
  cardiologia: "Cardiología",
  cirugia: "Cirugía",
  endocrinologia: "Endocrinología",
  especialidades: "Especialidades",
  gastroenterologia: "Gastroenterología",
  geriatria: "Geriatría",
  "ginecologia-obstetricia": "Ginecología y obstetricia",
  hematologia: "Hematología",
  indicaciones: "Indicaciones",
  infectologia: "Infectología",
  nefrologia: "Nefrología",
  neurologia: "Neurología",
  pediatria: "Pediatría",
  procedimientos: "Procedimientos",
  psiquiatria: "Psiquiatría",
  respiratorio: "Respiratorio",
  reumatologia: "Reumatología",
  "salud-publica": "Salud pública",
  traumatologia: "Traumatología",
  valores: "Valores de referencia",
};

export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ ]+/g, " ")
    .trim();
}

// Palabras que no ayudan a encontrar un resumen.
const VACIAS = new Set(["de", "del", "la", "el", "los", "las", "y", "en", "por", "con", "sin", "a", "o", "un", "una", "al", "post", "pop"]);

interface Entrada {
  pagina: PaginaLaficha;
  titulo: string;
  palabras: string[];
  clinica: boolean;
}

const entradas: Entrada[] = (indice.paginas as Crudo[]).map((p) => {
  const titulo = normalizar(p.t);
  return {
    pagina: { titulo: p.t, url: indice.base + p.u, especialidad: NOMBRES[p.e] ?? p.e },
    titulo,
    palabras: titulo.split(" ").filter((w) => w.length > 2 && !VACIAS.has(w)),
    clinica: !["procedimientos", "indicaciones", "valores", "salud-publica"].includes(p.e),
  };
});

export const fechaIndice: string = indice.generado;
export const totalPaginas = entradas.length;

/**
 * Busca resúmenes por palabras. Cada palabra de la consulta debe aparecer como inicio de
 * alguna palabra del título («pancrea» encuentra «pancreatitis»). Ordena por cuántas
 * palabras coinciden y prefiere títulos cortos, que suelen ser el tema exacto.
 */
export function buscarEnLaficha(consulta: string, limite = 6, soloClinicas = false): PaginaLaficha[] {
  const terminos = normalizar(consulta)
    .split(" ")
    .filter((w) => w.length > 2 && !VACIAS.has(w));
  if (!terminos.length) return [];
  const puntuadas: { entrada: Entrada; puntos: number }[] = [];
  for (const entrada of entradas) {
    if (soloClinicas && !entrada.clinica) continue;
    let coincidencias = 0;
    for (const termino of terminos) {
      if (entrada.palabras.some((w) => w.startsWith(termino) || (termino.length >= 5 && w.startsWith(termino.slice(0, -1))))) coincidencias++;
    }
    if (!coincidencias) continue;
    // Con una sola palabra basta; con varias, se exige al menos la mitad.
    if (terminos.length > 1 && coincidencias < Math.ceil(terminos.length / 2)) continue;
    const exacta = entrada.titulo === normalizar(consulta) ? 5 : 0;
    puntuadas.push({ entrada, puntos: coincidencias * 10 + exacta - entrada.palabras.length * 0.1 });
  }
  return puntuadas
    .sort((a, b) => b.puntos - a.puntos)
    .slice(0, limite)
    .map((p) => p.entrada.pagina);
}
