// Cifrado de la base con una clave derivada del PIN.
//
// PBKDF2-SHA-256 deriva una clave AES-GCM de 256 bits desde el PIN y una sal aleatoria.
// AES-GCM autentica el contenido: un PIN equivocado no produce basura, produce un error.
// La clave nunca se guarda: vive en memoria mientras Ronda está desbloqueada.

export const ITERACIONES = 600_000; // recomendación OWASP 2023 para PBKDF2-SHA-256

export interface Sobre {
  version: 1;
  sal: Uint8Array;
  iv: Uint8Array;
  datos: Uint8Array;
  iteraciones: number;
}

const cifrador = (): SubtleCrypto => globalThis.crypto.subtle;

export function aleatorio(bytes: number): Uint8Array {
  return globalThis.crypto.getRandomValues(new Uint8Array(bytes));
}

export async function derivarClave(pin: string, sal: Uint8Array, iteraciones = ITERACIONES): Promise<CryptoKey> {
  const material = await cifrador().importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
  return cifrador().deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: sal as BufferSource, iterations: iteraciones },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function cifrar(clave: CryptoKey, sal: Uint8Array, datos: Uint8Array, iteraciones = ITERACIONES): Promise<Sobre> {
  const iv = aleatorio(12);
  const cifrado = await cifrador().encrypt({ name: "AES-GCM", iv: iv as BufferSource }, clave, datos as BufferSource);
  return { version: 1, sal, iv, datos: new Uint8Array(cifrado), iteraciones };
}

export class PinIncorrecto extends Error {
  constructor() {
    super("PIN incorrecto");
    this.name = "PinIncorrecto";
  }
}

export async function descifrar(clave: CryptoKey, sobre: Sobre): Promise<Uint8Array> {
  try {
    const claro = await cifrador().decrypt({ name: "AES-GCM", iv: sobre.iv as BufferSource }, clave, sobre.datos as BufferSource);
    return new Uint8Array(claro);
  } catch {
    throw new PinIncorrecto();
  }
}

/** Reglas mínimas del PIN: 6 dígitos o más, sin secuencias ni repeticiones obvias. */
export function problemaDelPin(pin: string): string | null {
  if (!/^\d{6,12}$/.test(pin)) return "El PIN debe tener entre 6 y 12 dígitos.";
  if (/^(\d)\1+$/.test(pin)) return "El PIN no puede repetir un solo dígito.";
  const asc = "01234567890123456789";
  const desc = "98765432109876543210";
  if (asc.includes(pin) || desc.includes(pin)) return "El PIN no puede ser una secuencia.";
  return null;
}

// Formato del archivo de respaldo: cabecera de texto legible + sobre en base64.
const MARCA = "RONDA-RESPALDO-1";

function aBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function deBase64(texto: string): Uint8Array {
  const s = atob(texto);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes;
}

export function sobreATexto(sobre: Sobre): string {
  return JSON.stringify({
    formato: MARCA,
    iteraciones: sobre.iteraciones,
    sal: aBase64(sobre.sal),
    iv: aBase64(sobre.iv),
    datos: aBase64(sobre.datos),
  });
}

export function textoASobre(texto: string): Sobre {
  let crudo: Record<string, unknown>;
  try {
    crudo = JSON.parse(texto) as Record<string, unknown>;
  } catch {
    throw new Error("El archivo no es un respaldo de Ronda.");
  }
  if (crudo.formato !== MARCA) throw new Error("El archivo no es un respaldo de Ronda.");
  return {
    version: 1,
    iteraciones: Number(crudo.iteraciones) || ITERACIONES,
    sal: deBase64(String(crudo.sal)),
    iv: deBase64(String(crudo.iv)),
    datos: deBase64(String(crudo.datos)),
  };
}
