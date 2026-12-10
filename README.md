# Ronda

Gestión del paciente hospitalizado para el internado, para cualquier servicio: sala con
prioridades, pendientes e interconsultas, problemas y plan, signos vitales, laboratorio
con curvas, estudios, cirugía, indicaciones con plantillas, evolución SOAP, modo visita,
hoja impresa y traspaso entre integrantes. Conectada con
[laficha](https://jorgevillagrareyes-dotcom.github.io/laficha/).

**Úsala en:** https://jorgevillagrareyes-dotcom.github.io/ronda/

- **iPhone (Safari):** Compartir → Agregar a inicio.
- **Android (Chrome):** menú ⋮ → Instalar aplicación.
- **Computador (Chrome o Edge):** ícono de instalar en la barra de direcciones.

## Antes de usarla con pacientes

- **Sin identificadores:** usa un alias (cama, diagnóstico o sigla). Ronda rechaza RUT y
  números de ficha y avisa si el alias parece nombre y apellido.
- **Tus datos viven solo en tu dispositivo**, cifrados con tu PIN. No hay servidor: si
  pierdes el teléfono sin respaldo, se pierden. Descarga respaldos desde Ajustes.
- Ronda no diagnostica, no prescribe y no reemplaza el registro oficial: lo que copias
  desde ella es una base que revisas en el sistema del hospital.
- Los egresados se borran solos a los 5 días (ajustable).

Qué protege y qué no: [`app/README.md`](app/README.md#seguridad-qué-protege-y-qué-no).

## El repositorio

- [`app/`](app/): la aplicación vigente (TypeScript, Vite, SQLite en el navegador). Cómo
  desarrollarla y probarla: [`app/README.md`](app/README.md).
- Las carpetas `📁`: la bóveda de Obsidian del proyecto (constitución, visión, ADR, plan).
  Decisión de arquitectura vigente: [ADR-006](📁%2010.%20ADR/ADR-006%20-%20Ronda%20instalable%20sin%20servidor.md).
- [`ESTADO-VIGENTE.md`](ESTADO-VIGENTE.md): la única fuente de estado.
- [`application/ronda-pilot/`](application/ronda-pilot/): el piloto 0.9.0 con servidor
  Python y datos ficticios, **archivado** el 10-12-2026 (etiqueta `piloto-0.9.0`).
