# I0 - Cimientos del piloto web individual

**Versión:** 0.1  
**Estado:** Implementado; validación visual manual pendiente  
**Última actualización:** 09-08-2026

## Propósito

Registrar de forma verificable qué se construyó en el primer incremento, cómo reproducirlo, qué pruebas lo respaldan y qué no debe inferirse de su existencia. La implementación detallada está en `outputs/wardos-pilot`; esta nota conserva el estado y las decisiones dentro de la bóveda.

## Decisiones confirmadas aplicadas

- Piloto individual.
- Aplicación web adaptable a celular.
- Pacientes exclusivamente ficticios, urgentes y electivos.
- Gestión primero y sugerencias deshabilitadas.
- Paciente nuevo completamente vacío y aislado.
- Sin supervisión ni aprobación clínica.
- Fuente hospitalaria oficial externa y sin integración.

## Capacidades implementadas

### Acceso individual

- Primera configuración disponible desde la web solo si no existe ningún usuario y la solicitud proviene de loopback.
- Iniciador de Windows que abre el servidor y el navegador sin exigir comandos manuales.
- Usuario, equipo y organización aprovisionados mediante un script interactivo.
- Contraseña mínima de 12 caracteres derivada con scrypt.
- Sesión revocable de duración limitada.
- Cookie `HttpOnly` y `SameSite=Strict`.
- Protección CSRF para toda mutación autenticada.
- Limitación de cinco intentos de login por IP en cinco minutos.

### Persistencia y aislamiento

- Esquema versionado mediante migración SQL.
- Tablas de organización, equipo, membresía, usuario, sesión, paciente, episodio, prioridad y auditoría.
- Toda consulta de episodios verifica usuario, membresía y equipo.
- Paciente y episodio reciben identificadores nuevos e independientes.
- Las claves foráneas están activadas.
- La escritura usa una transacción explícita y se revierte completamente al fallar.

### Ingreso mínimo desde cero

- Alias o nombre inventado obligatorio.
- Edad ficticia opcional, limitada al alcance adulto.
- Tipo de caso urgente/electivo obligatorio.
- Fecha, ubicación y causa de hospitalización opcionales.
- Confirmación explícita de caso completamente ficticio.
- Ningún campo clínico contiene un valor de ejemplo guardado.
- Al abrir el episodio, problemas, trayectoria, laboratorio, pendientes, examen y plan muestran `Sin registrar` o `No evaluado`.

### Censo y prioridad

- Censo vacío y censo con tarjetas.
- Días de hospitalización calculados solo cuando existe fecha.
- Prioridad personal `Sin priorizar`, `Crítica`, `Alta`, `Habitual` o `Baja`.
- Prioridad crítica o alta exige motivo visible.
- Actualizar prioridad no cambia una prioridad global ni genera una interpretación médica.

### Auditoría

Eventos implementados:

- inicio de sesión;
- cierre de sesión;
- creación de episodio;
- modificación de prioridad.

Cada evento conserva request ID, actor, equipo, entidad y cambio pertinente. La actividad visible es una lectura humana del registro.

### Interfaz móvil

- Diseño responsivo con quiebre principal a 720 px.
- Navegación inferior en celular.
- Diálogos a pantalla completa en móvil.
- `safe-area` para dispositivos con recortes.
- controles táctiles de al menos 42–46 px.
- reducción de animaciones según preferencia del sistema.
- manifiesto PWA e ícono instalable.
- service worker limitado a archivos estáticos.

## Rutas implementadas

| Método | Ruta | Resultado |
|---|---|---|
| GET | `/api/health` | Salud y política sintética. |
| GET | `/api/setup-status` | Indica si falta crear el acceso inicial. |
| POST | `/api/setup` | Configura una sola vez el piloto individual desde loopback. |
| GET/POST/DELETE | `/api/session` | Consultar, iniciar y cerrar sesión. |
| GET/POST | `/api/episodes` | Listar y crear episodios accesibles. |
| GET | `/api/episodes/{id}` | Abrir un episodio accesible. |
| PATCH | `/api/episodes/{id}/priority` | Actualizar prioridad personal. |
| GET | `/api/activity` | Actividad del equipo accesible. |

## Pruebas ejecutadas

La suite automática contiene 16 pruebas y verifica:

- hash de contraseña y rechazo de credenciales incorrectas;
- token de sesión almacenado como digest;
- respuesta de salud sin contenido clínico;
- login y creación autenticada;
- mutación rechazada sin CSRF;
- aislamiento entre dos equipos ficticios;
- acceso directo por ID no autorizado;
- ausencia de herencia entre dos pacientes consecutivos;
- rechazo si no se confirma el carácter ficticio;
- auditoría separada por equipo;
- formulario sin valores clínicos precargados;
- identificadores HTML únicos;
- API excluida de la caché PWA;
- ausencia de `localStorage`, `sessionStorage` e IndexedDB clínicos;
- configuración inicial realizada una sola vez;
- aceptación obligatoria de la política de pacientes ficticios durante la configuración.

**Resultado actual:** 16/16 pruebas automáticas aprobadas después de corregir dos defectos detectados durante la primera ejecución: normalización de valores nulos y cierre de conexiones SQLite en Windows.

## Reproducción resumida

1. Instalar Python 3.12.x.
2. En Windows, abrir `INICIAR_WARDOS.cmd` con doble clic.
3. Crear el acceso desde la pantalla de primera apertura.
4. Mantener abierta la ventana del servidor durante el uso.
5. Como alternativa manual, copiar `.env.example`, ejecutar `scripts/check.py`, crear el usuario y ejecutar `scripts/run.py`.
6. Ejecutar `python -m unittest discover -s tests -v` antes de cada cambio.

La guía completa, incluidos Windows, macOS/Linux, respaldos y troubleshooting, está junto al código.

## Validación todavía pendiente

- inspección visual final en navegador de escritorio;
- inspección a 390×844 y 360×740;
- navegación completa por teclado;
- prueba con lector de pantalla;
- prueba desde un teléfono real después de disponer de HTTPS controlado;
- restauración manual ejercitada siguiendo el runbook.

La conexión automatizada al navegador del entorno de trabajo no estuvo disponible durante esta ejecución. No se marca la validación visual como aprobada por inspección de código solamente.

## Límites de seguridad

- No autorizado para datos reales.
- El servidor de desarrollo no es apto para producción.
- La base local no está cifrada.
- No existe MFA, SSO o recuperación de contraseña.
- No hay backup automático, monitoreo o alta disponibilidad.
- No debe exponerse directamente a una red hospitalaria.

## Siguiente incremento

I1 debe ampliar el episodio sin debilitar los invariantes de I0:

1. ingreso clínico progresivo y editable;
2. estados borrador/activo/traslado/alta/cancelación;
3. correcciones con versión esperada;
4. lista explícita de datos faltantes;
5. ubicación, traslado y alta sin perder trabajo;
6. pruebas de concurrencia y reconciliación inicial.

## Clasificación

### Decisiones confirmadas

- contexto individual, web móvil y sintético;
- ausencia total de datos reales en el piloto;
- ingreso vacío y gestión primero.

### Decisión técnica aceptada para I0

- stack de [[ADR-005 - Arquitectura del piloto web I0]].

### Preguntas abiertas

- alojamiento HTTPS del piloto móvil;
- PWA versus aplicación móvil nativa posterior;
- stack de producción y migración de SQLite;
- requisitos de conectividad y modo degradado;
- momento de habilitar colaboración multiusuario.
