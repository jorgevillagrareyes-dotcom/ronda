const CACHE_NAME = "ronda-pilot-v0.9.0-indicaciones-tipo-40";
// El cliente dejó de ser un archivo: `app.js` arranca y los módulos tienen el contenido.
// Si no se guardan todos, sin conexión la aplicación carga y se queda a medias, que es
// peor que no cargar.
const STATIC_ASSETS = [
  "/", "/styles.css", "/print.css", "/icon.svg", "/manifest.webmanifest",
  "/app.js",
  "/modules/nucleo.js", "/modules/etiquetas.js", "/modules/sesion.js",
  "/modules/censo.js", "/modules/paciente.js", "/modules/indicaciones.js",
  "/modules/laboratorio.js", "/modules/gestion.js", "/modules/composicion.js",
  "/modules/perioperatorio.js", "/modules/visita.js", "/modules/vistas.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});
