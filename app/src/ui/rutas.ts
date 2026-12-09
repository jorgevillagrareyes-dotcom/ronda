// Rutas por hash: funcionan en GitHub Pages sin configurar el servidor.

export type Ruta = { vista: "sala" } | { vista: "paciente"; id: string } | { vista: "ajustes" } | { vista: "egresados" } | { vista: "pendientes" } | { vista: "visita"; id: string | null } | { vista: "imprimir" };

export function rutaActual(): Ruta {
  const partes = location.hash.replace(/^#\/?/, "").split("/");
  if (partes[0] === "p" && partes[1]) return { vista: "paciente", id: partes[1] };
  if (partes[0] === "ajustes") return { vista: "ajustes" };
  if (partes[0] === "egresados") return { vista: "egresados" };
  if (partes[0] === "pendientes") return { vista: "pendientes" };
  if (partes[0] === "imprimir") return { vista: "imprimir" };
  if (partes[0] === "visita") return { vista: "visita", id: partes[1] || null };
  return { vista: "sala" };
}

export function ir(ruta: string): void {
  location.hash = `#${ruta}`;
}
