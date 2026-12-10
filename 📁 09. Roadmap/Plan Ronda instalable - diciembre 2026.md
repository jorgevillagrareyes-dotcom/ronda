# Plan Ronda instalable — 9 de diciembre de 2026 a 8 de enero de 2027

Basado en [[ADR-006 - Ronda instalable sin servidor]] y en la auditoría del 09-12-2026.

## Auditoría del piloto 0.9.0

**Lo que está bien y se conserva**
- 213 pruebas aprobadas también en macOS (46,8 s) y CI verde en GitHub.
- Reglas clínicas sólidas: ingreso vacío, ausencia explícita, SOAP solo con datos confirmados y plan humano separado.
- Interfaz ya dividida en 12 módulos; HTML escapado de forma sistemática (`escapeHtml`) y CSP estricta.
- Indicaciones, laboratorio con cálculos pareados, modo visita y hoja impresa ya probados con uso real ficticio.

**Lo que sobra o frena**
1. **Arquitectura de servidor para un solo usuario:** 74 tablas (unas 30 solo de revisiones), 113 rutas API, organizaciones, equipos, sesiones y CSRF.
2. **Código vivo sin interfaz:** tratamiento hospitalario, conciliación, cursos antimicrobianos y biblioteca de evidencia (el defecto H5 sigue latente).
3. **Dos archivos gigantes:** `composition.py` (2.411 líneas) y `clinical.py` (2.051).
4. **Atado a Windows:** lanzadores `.cmd`, Edge en modo app y Ronda.exe.
5. **Sin teléfono real:** depende de un servidor HTTPS que no existe.
6. **Acoplado a Cirugía:** perioperatorio y plantillas se muestran a todo paciente.
7. **No preparado para datos reales:** base sin cifrar, sin detección de RUT y respaldo manual.
8. **Repositorio con ruido:** informes fechados, salidas de Claude y capturas de diseño en la raíz.

## Qué queda en la aplicación nueva

Mi sala, ingreso clínico, problemas con enlace a laficha, indicaciones con plantillas, laboratorio con curvas y cálculos, evolución SOAP, pendientes e interconsultas, procedimientos y estudios, perioperatorio (solo si el paciente tiene cirugía), modo visita, hoja impresa, traspaso entre integrantes por archivo, exportar/importar, respaldo cifrado y PIN.

## Calendario

### Semana 1 · 9–15 dic · Cimientos
- Proyecto `app/` con Vite + TypeScript, sqlite-wasm/OPFS y esquema depurado.
- Enrutador local que responde el mismo contrato `api()` de la interfaz.
- PIN, cifrado, bloqueo por inactividad y detector de RUT.
- Estilo laficha: fuentes, colores, encabezado y tarjetas.
- Publicación automática en GitHub Pages; repositorio público tras revisar su contenido.
- Índice de laficha (título, ruta y sinónimos) generado desde su repositorio.

### Semana 2 · 16–22 dic · Núcleo de sala
- Mi sala, ingreso, problemas con buscador de laficha, pendientes, traspaso e indicaciones con plantillas.

### Semana 3 · 23–29 dic · Registro diario
- Laboratorio, evolución SOAP, procedimientos/estudios, perioperatorio condicional, modo visita e impresión.

### Semana 4 · 30 dic–8 ene · Ampliación y uso
- Plantillas e indicaciones sin servicio fijo; problemas de cualquier especialidad.
- ~~Importar los pacientes del piloto 0.9.0.~~ Descartado el 10-12-2026: el piloto solo contiene pacientes ficticios y no deben mezclarse con los reales.
- Pruebas de navegador en 1440 y 390, accesibilidad, revisión de seguridad e instalación en el teléfono real de Jorge.
- Cinco días de uso real y corrección de lo encontrado.

## Criterio de "utilizable"
Instalada en el celular y el computador de Jorge, funcionando sin conexión, con PIN y respaldo, y cubriendo un día completo de sala con pacientes de cualquier servicio sin volver al papel.
