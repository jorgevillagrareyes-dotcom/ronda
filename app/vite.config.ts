import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

const paquete = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

/**
 * Genera sw.js al compilar, con la lista exacta de archivos de esta versión. El service
 * worker guarda la aplicación completa al instalarse, así Ronda abre sin conexión.
 * Solo guarda archivos de la aplicación: los pacientes viven en IndexedDB, cifrados.
 */
function serviceWorker(): Plugin {
  return {
    name: "ronda-service-worker",
    apply: "build",
    generateBundle(_opciones, bundle) {
      const archivos = ["./", ...Object.keys(bundle).filter((f) => !f.endsWith(".map"))];
      const publicos = ["manifest.webmanifest", "iconos/icono.svg", "iconos/icono-180.png", "iconos/icono-192.png", "iconos/icono-512.png", "fuentes/source-sans-3.woff2", "fuentes/source-serif-4.woff2"];
      const plantilla = readFileSync(new URL("./src/sw-plantilla.js", import.meta.url), "utf8");
      const huella = `${paquete.version}-${Date.now().toString(36)}`;
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: plantilla.replace("__ARCHIVOS__", JSON.stringify([...archivos, ...publicos])).replace("__VERSION__", huella),
      });
    },
  };
}

export default defineConfig({
  base: "./",
  define: { __VERSION__: JSON.stringify(paquete.version) },
  optimizeDeps: { exclude: ["@sqlite.org/sqlite-wasm"] },
  build: { target: "es2022", assetsInlineLimit: 0, sourcemap: false },
  plugins: [serviceWorker()],
});
