# ADR-006 — Ronda instalable sin servidor

**Estado:** Aceptado por Jorge · **Fecha:** 09-12-2026
**Reemplaza:** ADR-005 para la aplicación de uso. El piloto Python 0.9.0 se conserva como referencia hasta que la nueva versión lo iguale.

## Contexto

Jorge quiere usar Ronda en sala dentro de un mes, en celular y computador, instalada como laficha. El piloto 0.9.0 corre un servidor Python local con equipos, sesiones y CSRF: no se puede usar en un teléfono sin un alojamiento HTTPS ni sin resolver la seguridad de un servidor con datos clínicos.

## Decisiones de Jorge (03-12-2026 y 09-12-2026)

1. **Pacientes reales no identificados.** Alias, cama y datos clínicos; nunca nombre, RUT ni número de ficha.
2. **Aplicación web instalable sin servidor** (PWA), publicada en GitHub Pages igual que laficha. Los datos viven solo en el dispositivo.
3. **Un solo usuario.** El traspaso entre integrantes se conserva por medio de un archivo exportado.
4. **PIN** en lugar de usuario y contraseña.
5. **Repositorio público.** El código queda visible; ningún dato de paciente está en el repositorio.
6. **Conexión con laficha mediante enlaces** desde los problemas del paciente a su resumen.
7. **Todo paciente hospitalizado**, sin depender del servicio.
8. **Simplificar:** se retiran equipos, sesiones y login, la biblioteca de evidencia, el tratamiento hospitalario antiguo, las métricas del piloto y el historial de versiones visible.

## Decisión técnica

- TypeScript compilado con Vite, sin framework. La interfaz se reescribe con un constructor de DOM (`h()`), sin `innerHTML`; las reglas clínicas del piloto se trasladan desde Python con sus pruebas.
- SQLite en el navegador (sqlite-wasm oficial). Permite reutilizar el esquema SQL depurado y las consultas del piloto.
- SQLite vive en memoria y, tras cada cambio, se guarda cifrado en IndexedDB (OPFS exige cabeceras que GitHub Pages no permite).
- Diseño visual de laficha: Source Sans 3 y Source Serif 4 incluidas, blanco y grises con un acento `#1d5a66`.
- Service worker con la aplicación completa en caché: funciona sin conexión.

## Controles obligatorios por usar pacientes reales

- Bloqueo con PIN al abrir y tras 5 minutos sin uso; el PIN deriva la clave que cifra la base (AES-GCM, PBKDF2).
- Detección y bloqueo de RUT y de formatos de número de ficha en cualquier campo de texto; aviso ante nombres propios en el alias.
- Respaldo cifrado exportable y recordatorio de respaldo; pedir almacenamiento persistente al navegador.
- Sin analítica, sin fuentes ni bibliotecas desde CDN y sin red después de instalada.
- Borrado de pacientes dados de alta tras un plazo configurable.

## Consecuencias

- El teléfono pasa a ser plataforma de primera clase.
- Desaparecen la autenticación de servidor, CSRF y el aislamiento por equipo, que ya no aplican con un solo usuario.
- Si se pierde el dispositivo sin respaldo, se pierden los datos: el respaldo es parte del flujo.
- La colaboración en tiempo real queda fuera; si algún día se necesita, requiere un ADR nuevo con servidor.
- Usar datos clínicos, aunque no identificados, puede estar sujeto a la Ley 21.719 y a la normativa del hospital. Jorge debe confirmarlo con su centro.
