# Seguridad, privacidad y límites de I0–I7

## 1. Clasificación

I0–I7 constituyen un entorno de desarrollo y simulación con datos ficticios. Los controles implementados prueban principios de diseño; no autorizan procesar datos sensibles ni constituyen certificación de seguridad o validación clínica.

## 2. Activos protegidos

- credenciales del usuario del piloto;
- token de sesión y CSRF;
- casos ficticios y su coherencia;
- separación lógica entre equipos;
- historial de auditoría;
- integridad y disponibilidad de la base local.

## 3. Amenazas consideradas

| Amenaza | Control de I0 | Limitación pendiente |
|---|---|---|
| Robo de contraseña almacenada | scrypt, salt aleatorio de 16 bytes, comparación constante | No hay MFA ni proveedor de identidad. |
| Robo de token | token aleatorio de 32 bytes, solo hash en DB, cookie HttpOnly/SameSite | HTTP local no cifra tráfico; alojamiento exige HTTPS. |
| CSRF | token por sesión y comparación constante | Debe conservarse detrás de proxy y múltiples dominios. |
| Solicitud desde otro origen | comparación `Origin`–`Host` | Falta política de hosts permitidos para despliegue. |
| Fuerza bruta | 5 intentos por IP en 5 minutos | Contador en memoria; no sirve en múltiples instancias. |
| SQL injection | sentencias parametrizadas | Revisar cada nueva consulta y migración. |
| Cruce de pacientes/equipos | consultas unen membresía y `team_id` | Requiere revisión independiente antes de colaboración real. |
| XSS persistente | escape de contenido antes de plantillas, CSP | Preferir creación DOM sin HTML al ampliar contenido libre. |
| Clickjacking | CSP `frame-ancestors 'none'` y `X-Frame-Options: DENY` | Ajustar solo si existe integración autorizada. |
| Fuga por caché | API `no-store`; service worker excluye `/api/` | Revisar cachés de proxy al alojar. |
| Pérdida parcial de escritura | dato y auditoría en transacción | Probar restauración y almacenamiento duradero. |
| Traversal de archivos | ruta estática resuelta dentro de `public` | Mantener archivos sensibles fuera de `public`. |
| Cuerpo excesivo | máximo JSON global de 128 KB y límites de texto/campos por dominio | Aplicar límites específicos y carga separada de archivos antes de imágenes/documentos. |

## 4. Contraseñas

- longitud mínima: 12 caracteres;
- derivación: scrypt `N=16384`, `r=8`, `p=1`, salida 64 bytes;
- salt: 16 bytes criptográficamente aleatorios;
- formato versionable: `scrypt$N$r$p$salt$hash`;
- la API responde igual para usuario inexistente y contraseña incorrecta;
- se calcula un hash dummy para reducir diferencias temporales.

Antes de producción deben calibrarse parámetros contra hardware objetivo, política institucional, MFA y recuperación segura.

## 5. Sesiones

- token crudo: `secrets.token_urlsafe(32)`;
- persistencia: SHA-256 del token;
- CSRF independiente: `token_urlsafe(24)`;
- duración configurable de 1 a 24 horas;
- cierre: `revoked_at` y cookie con `Max-Age=0`;
- cookie: `HttpOnly`, `SameSite=Strict`, `Path=/`;
- `Secure` se activa con `WARDOS_COOKIE_SECURE=true` cuando exista HTTPS.

No registrar tokens, hashes, contraseñas o CSRF en auditoría y logs.

## 6. Cabeceras

- `Content-Security-Policy` restringida al mismo origen;
- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy: no-referrer`;
- `X-Frame-Options: DENY`;
- `Permissions-Policy` niega cámara, micrófono, geolocalización, pagos y USB;
- `Cache-Control: no-store` en API.

HTTPS/HSTS no están disponibles en el servidor local y son obligatorios al alojar.

## 7. Política sintética por diseño

- `organizations.synthetic_only` solo acepta `1`;
- `patients.fictional_confirmed` solo acepta `1`;
- la API exige `fictionalConfirmed === true`;
- la interfaz muestra advertencias en login, censo e ingreso;
- la configuración rechaza `WARDOS_ENV=production`;
- el formulario evita pedir RUT, ficha, teléfono, dirección o contacto.
- la configuración web inicial solo funciona desde loopback, exige aceptación sintética y se deshabilita al existir un usuario.

Estos controles reducen el riesgo, pero no pueden detectar por sí solos que un usuario haya escrito un nombre real. La capacitación y revisión siguen siendo necesarias.

## 8. Registro y auditoría

Familias de eventos actuales:

- `SESSION_STARTED`;
- `SESSION_ENDED`;
- `EPISODE_CREATED`;
- `ROUND_PRIORITY_CHANGED`;
- creación, corrección y transición de problemas, objetivos, planes, tareas e interconsultas;
- creación, guardado, confirmación y corrección de encuentros;
- creación/actualización de dispositivos y catálogos;
- creación, corrección y transición de laboratorios, paneles y extracciones confirmadas.
- inicio/término de preparación de visita y exportación de hoja de ronda;
- activación/desactivación de biblioteca y evaluación de sugerencias, incluida la retención por datos ausentes.

Cada evento contiene `request_id`, actor, equipo, tipo de entidad, ID y cambios pertinentes. Una interfaz de actividad agrupada no reemplaza el registro granular.

## 9. Hallazgos y límites aceptados para I0

1. `http.server` no es apto para producción.
2. HTTP local no ofrece confidencialidad de red.
3. SQLite local no está cifrado en reposo.
4. No existe MFA, SSO ni recuperación de cuenta.
5. El rate limiter se reinicia con el proceso.
6. La auditoría es inmutable por aplicación, no criptográficamente encadenada.
7. No existen backups automáticos ni monitoreo externo.
8. Un administrador del computador puede leer/modificar los archivos.
9. No se ha realizado pentest o revisión independiente.
10. No existe evaluación jurídica o regulatoria para datos reales.
11. La ficha I7 inicial está en estado `DRAFT`; su presencia técnica no equivale a revisión clínica independiente.
12. La biblioteca local no comprueba automáticamente que una fuente siga vigente ni adapta recomendaciones a disponibilidad, resistencia o protocolos del centro.
13. Una evaluación puede contener contenido clínico ficticio en la auditoría; sigue prohibido usar datos reales.

## 10. Puerta previa a datos reales

No basta con “cambiar una variable”. Se requiere:

- definir rol oficial, responsable y centro;
- evaluación jurídica chilena y base de tratamiento;
- análisis de riesgos y amenazas independiente;
- aplicación/servidor de producción mantenido;
- HTTPS, HSTS, proxy y gestión de certificados;
- cifrado en reposo y gestión de llaves;
- identidad institucional, MFA y ciclo de altas/bajas;
- permisos mínimos y pruebas de autorización;
- retención, corrección, exportación y eliminación justificadas;
- backups cifrados y restauraciones ejercitadas;
- observabilidad, alertas y respuesta a incidentes;
- pruebas de seguridad, usabilidad y seguridad clínica;
- acuerdo explícito sobre la fuente oficial.
