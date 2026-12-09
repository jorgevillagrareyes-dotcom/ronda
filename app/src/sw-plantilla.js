// Service worker de Ronda. Lo genera vite.config.ts con la lista de archivos de la versión.
// Estrategia: la aplicación completa se guarda al instalar y se sirve desde la caché.
// Una versión nueva se descarga en segundo plano y se activa al cerrar y abrir Ronda.
const CACHE = "ronda-__VERSION__";
const ARCHIVOS = __ARCHIVOS__;

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARCHIVOS)));
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches.keys().then((claves) => Promise.all(claves.filter((c) => c.startsWith("ronda-") && c !== CACHE).map((c) => caches.delete(c)))),
  );
});

self.addEventListener("fetch", (evento) => {
  const pedido = evento.request;
  if (pedido.method !== "GET" || new URL(pedido.url).origin !== self.location.origin) return;
  evento.respondWith(
    caches.match(pedido, { ignoreSearch: true }).then((guardada) => {
      if (guardada) return guardada;
      if (pedido.mode === "navigate") return caches.match("./");
      return fetch(pedido);
    }),
  );
});
