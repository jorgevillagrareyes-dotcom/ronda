# ADR-005 — Arquitectura del piloto web I0

**Estado:** Aceptado para el piloto sintético  
**Fecha:** 09-08-2026  
**Alcance:** I0; reemplazable antes de cualquier despliegue con datos reales

## Contexto

El primer piloto confirmado será individual, web, cómodo de usar desde celular y utilizará exclusivamente pacientes ficticios urgentes y electivos. I0 debe demostrar acceso, aislamiento de pacientes, persistencia, auditoría, formularios vacíos y pruebas reproducibles sin introducir todavía la complejidad clínica de I1–I7.

El entorno de trabajo dispone de Python 3.12.13 y Node.js 24.14.0, pero no de una aplicación previa ni de dependencias de frameworks instaladas. El módulo SQLite integrado en esa versión de Node todavía no constituye una base estable suficiente para justificar la arquitectura. Python 3.12 incluye una interfaz SQLite madura y funciones criptográficas apropiadas para un piloto local.

## Decisión

Para I0 se construye una aplicación modular con:

- Python 3.12.x;
- SQLite mediante la biblioteca estándar;
- servidor HTTP local basado en `ThreadingHTTPServer`;
- cliente web con HTML semántico, CSS responsivo y JavaScript sin compilación;
- aplicación PWA preparada, almacenando en caché solo archivos estáticos;
- pruebas mediante `unittest` y clientes HTTP estándar;
- cero dependencias externas de ejecución.

El código reproducible se entrega en `outputs/wardos-pilot` y la documentación técnica detallada se mantiene junto al código.

## Límites obligatorios

- `WARDOS_ENV` solo admite `development` o `test`.
- El servidor escucha en `127.0.0.1` por defecto.
- La organización y cada paciente están restringidos a datos ficticios.
- El servidor incluido no se considera apto para producción.
- No se autoriza exponerlo directamente a una red hospitalaria.
- Probar desde un teléfono real requiere alojamiento HTTPS controlado; cambiar el host a `0.0.0.0` no es una solución segura.

## Controles incluidos

- contraseña scrypt con salt aleatorio;
- token de sesión aleatorio, almacenado únicamente como digest;
- cookie `HttpOnly`, `SameSite=Strict` y expiración configurable;
- CSRF, comprobación de origen y limitación básica de login;
- consultas siempre acotadas a usuario, membresía y equipo;
- transacción única para dato y auditoría;
- claves foráneas, WAL, sincronización completa y comprobación de integridad;
- cabeceras CSP, `no-store`, `nosniff`, anti-frame y política de permisos;
- límite de cuerpo JSON;
- service worker excluyendo `/api/`;
- ausencia de almacenamiento clínico en el navegador.

## Consecuencias positivas

- Una instalación limpia no necesita descargar dependencias.
- El código ejecutado es pequeño y completamente revisable.
- Puede probarse el modelo de aislamiento y auditoría antes de construir módulos clínicos.
- El cliente web puede evolucionar sin invalidar el modelo conceptual.
- SQLite permite un piloto individual y una migración posterior a PostgreSQL si la colaboración lo exige.

## Costos y deuda aceptada

- `http.server` debe reemplazarse o endurecerse antes de alojamiento.
- No hay HTTPS, MFA, SSO, cifrado de base, monitoreo externo ni backups automáticos.
- El rate limiter es local al proceso.
- La auditoría no está encadenada criptográficamente.
- La base SQLite no es la decisión de persistencia definitiva.
- La experiencia PWA o móvil nativa final continúa abierta.

## Alternativas consideradas

### Framework web completo y PostgreSQL desde I0

Postergado. Aumenta dependencias y operación antes de demostrar el flujo individual. Debe reevaluarse para colaboración, alojamiento o datos autorizados.

### Node.js con SQLite integrado

Postergado. El runtime disponible es utilizable para herramientas, pero su módulo SQLite aún se encontraba en una fase previa a estabilidad suficiente para convertirlo en dependencia central del piloto.

### Solo prototipo estático

Rechazado. No permite verificar autenticación, transacciones, auditoría o aislamiento de pacientes.

## Evidencia requerida para revisar este ADR

- necesidad de colaboración concurrente;
- decisión de alojamiento;
- prueba desde celular real;
- autorización institucional o de datos reales;
- requisitos de disponibilidad y recuperación;
- necesidad de integración hospitalaria.

## Relación

- [[Plan de implementación técnica del MVP]]
- [[I0 - Cimientos del piloto web individual]]
- [[Modelo de datos y estados del MVP]]
- [[ADR-002 - Gestión primero]]

