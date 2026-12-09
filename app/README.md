# Ronda instalable

Gestión del paciente hospitalizado para el internado. Aplicación web instalable (PWA): sin servidor, funciona sin conexión y guarda los pacientes **cifrados solo en el dispositivo**. Decisión en [ADR-006](../📁%2010.%20ADR/ADR-006%20-%20Ronda%20instalable%20sin%20servidor.md).

- Pacientes reales **sin identificar**: alias, cama y datos clínicos. Ronda rechaza un RUT o un número de ficha en cualquier campo.
- Se abre con un **PIN** que cifra la base (AES-GCM 256, clave PBKDF2-SHA-256 de 600.000 iteraciones). Se bloquea tras 5 minutos sin uso.
- **Respaldo**: archivo `.ronda` cifrado con el PIN. Ajustes → Descargar respaldo.
- Problemas y motivo enlazan a los resúmenes de [laficha](https://jorgevillagrareyes-dotcom.github.io/laficha/).
- Ronda organiza y recuerda; no diagnostica ni prescribe.

## Instalar

Abre la dirección publicada en GitHub Pages y:

- **iPhone (Safari):** Compartir → Agregar a inicio.
- **Android (Chrome):** menú ⋮ → Instalar aplicación.
- **Computador (Chrome o Edge):** ícono de instalar en la barra de direcciones.

Cada dispositivo tiene su propia base. Para pasar pacientes de uno a otro, descarga un respaldo en el primero y restáuralo en el segundo con el mismo PIN.

## Seguridad: qué protege y qué no

Revisión del 9 de diciembre de 2026 (semana 4).

**Protege:**
- Los datos viven solo en el dispositivo, cifrados con AES-GCM y una clave derivada del PIN (PBKDF2-SHA-256, 600 000 iteraciones). Sin servidor, sin analítica, sin recursos de terceros.
- Bloqueo tras 5 minutos sin uso o al recargar; espera creciente tras PIN incorrectos.
- Ningún campo acepta un RUT válido ni un número de ficha, tampoco al importar un traspaso.
- El texto del usuario nunca se interpreta como HTML (no se usa `innerHTML`); la política de seguridad (CSP) prohíbe scripts y estilos en línea, y el recorrido falla si algo la viola.
- El traspaso viaja cifrado con un código de un solo uso; al recibirlo se revalida todo y se descartan enlaces que no sean a laficha.

**No protege (límites conocidos):**
- Un PIN de 6 dígitos tiene un millón de combinaciones. Si alguien copia los datos del navegador de un dispositivo desbloqueado, puede probarlas fuera de línea; con un computador potente tardaría horas o días. Usa un PIN largo (hasta 12 dígitos) y el bloqueo del propio teléfono.
- Lo que copias (hoja de indicaciones, evolución) queda en el portapapeles del sistema, y la hoja impresa es papel: destrúyela al terminar el turno.
- El respaldo `.ronda` se abre con el PIN vigente al descargarlo: guárdalo en un lugar tuyo.
- Ronda no reemplaza el registro oficial ni valida decisiones clínicas.

## Desarrollo

Requiere Node 20 o superior.

```bash
npm install
npm run dev          # servidor de desarrollo
npm test             # pruebas de dominio, cifrado e identificadores (Vitest)
npm run build        # tipos + compilación en dist/
node scripts/recorrido.mjs   # recorrido en Chromium a 1440×1000 y 390×844 (tras build)
npm run laficha      # regenera src/datos/laficha.json desde ~/Desktop/Proyectos/laficha
node scripts/iconos.mjs      # regenera los íconos PNG desde iconos/icono.svg
```

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/db` | SQLite en memoria (sqlite-wasm), esquema y migraciones, bóveda cifrada en IndexedDB |
| `src/seguridad` | Cifrado con PIN y detección de RUT, número de ficha y nombres |
| `src/dominio` | Reglas de Ronda sin interfaz: episodios, laficha |
| `src/ui` | Vistas construidas con `h()`, sin `innerHTML` |
| `src/estilos` | Estilo de laficha: Source Sans 3 y Source Serif 4, blanco y grises, acento `#1d5a66` |
| `tests` | Pruebas Vitest |
| `scripts` | Índice de laficha, íconos y recorrido de navegador |

### Por qué memoria + instantánea cifrada y no OPFS

OPFS exige cabeceras COOP/COEP que GitHub Pages no permite. Además, así la base nunca toca el disco sin cifrar. Tras cada cambio la base completa se exporta, se cifra y se guarda en IndexedDB, conservando las dos copias anteriores para recuperar una escritura dañada.
