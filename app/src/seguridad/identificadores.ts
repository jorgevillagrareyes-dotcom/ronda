// Ronda guarda pacientes reales sin identificar (ADR-006). Este módulo impide que un RUT
// o un número de ficha entren a la base, y avisa cuando un alias parece un nombre real.
//
// Bloquear un RUT es una regla dura: se rechaza el guardado. El aviso de nombre es blando:
// el médico decide, porque un alias como «Sr. Cama 12» o «Pancreatitis 3B» es legítimo.

/** Dígito verificador de un RUT chileno (módulo 11). */
export function digitoVerificador(cuerpo: string): string {
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  return resto === 11 ? "0" : resto === 10 ? "K" : String(resto);
}

// Formatos: 12.345.678-5, 12345678-5, 12345678 5, 123456785 (sin guion, 8–9 caracteres).
const PATRON_RUT = /(?<![\d.])(\d{1,2}(?:\.\d{3}){2}|\d{7,8})\s*[-‐–]?\s*([\dkK])(?![\d])/g;

export function buscarRut(texto: string): string | null {
  for (const m of texto.matchAll(PATRON_RUT)) {
    const cuerpo = (m[1] ?? "").replace(/\./g, "");
    const dv = (m[2] ?? "").toUpperCase();
    if (cuerpo.length < 7) continue;
    if (digitoVerificador(cuerpo) === dv) return m[0].trim();
  }
  return null;
}

// «ficha 1234567», «N° ficha: 12345», «HC 998877», «NHC 123456». Los números de ficha
// suelen ir precedidos de su etiqueta; sin ella no se puede distinguir de un valor clínico.
const PATRON_FICHA = /\b(?:n[°º.]?\s*(?:de\s+)?)?(?:ficha(?:\s+cl[ií]nica)?|nhc|hc|historia\s+cl[ií]nica)\s*(?:n[°º.]?|#|:)?\s*\d{4,}/i;

export function buscarFicha(texto: string): string | null {
  return texto.match(PATRON_FICHA)?.[0] ?? null;
}

export class DatoIdentificable extends Error {
  constructor(public readonly campo: string, public readonly hallazgo: string, tipo: "RUT" | "número de ficha") {
    super(`${campo}: parece contener un ${tipo} (${hallazgo}). Ronda no guarda datos que identifiquen al paciente.`);
    this.name = "DatoIdentificable";
  }
}

/** Lanza DatoIdentificable si algún campo de texto contiene un RUT o número de ficha. */
export function exigirSinIdentificadores(campos: Record<string, unknown>): void {
  for (const [campo, valor] of Object.entries(campos)) {
    if (typeof valor !== "string" || !valor) continue;
    const rut = buscarRut(valor);
    if (rut) throw new DatoIdentificable(campo, rut, "RUT");
    const ficha = buscarFicha(valor);
    if (ficha) throw new DatoIdentificable(campo, ficha, "número de ficha");
  }
}

// Palabras que hacen que un alias NO parezca un nombre propio.
const PALABRAS_CLINICAS = /\b(cama|sala|pieza|box|uci|uti|sr|sra|paciente|pcte|caso|post|pop|ingreso|\d)/i;

/**
 * Aviso blando: dos o más palabras capitalizadas seguidas, sin pista clínica, parecen
 * nombre y apellido («María González»). Devuelve el texto del aviso o null.
 */
export function avisoDeNombre(alias: string): string | null {
  const limpio = alias.trim();
  if (!limpio || PALABRAS_CLINICAS.test(limpio)) return null;
  const palabras = limpio.split(/\s+/);
  const capitalizadas = palabras.filter((p) => /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]{2,}$/.test(p));
  if (palabras.length >= 2 && capitalizadas.length >= 2) {
    return "El alias parece un nombre y apellido. Usa algo que no identifique al paciente, como la cama o el diagnóstico.";
  }
  return null;
}
