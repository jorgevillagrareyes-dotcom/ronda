# Informe de validación · Ronda 0.9 · 11 de septiembre de 2026

Documento fechado: describe lo que era cierto ese día. El estado vigente vive en
[ESTADO-VIGENTE.md](ESTADO-VIGENTE.md).

**Segunda edición, escrita después de corregir.** La primera versión de este informe
enumeró defectos, debilidades y riesgos. Esta versión los da por cerrados uno a uno, dice
cómo se comprobó cada corrección, y rehace la sección 7 con lo que queda de verdad.

---

## 1. Qué se ejecutó y qué salió

| Comprobación | Resultado |
| --- | --- |
| Pruebas internas | **200 aprobadas, 0 fallidas** (eran 178) |
| Recorrido de navegador (Edge, 1440×1000 y 390×844) | **66 pasos aprobados** |
| Acceso directo local | **2 recorridos aprobados** |
| Recorrido clínico completo de un día | **10 etapas, 54 interacciones** (eran 60) |
| Revisión estática (`ruff`) | **limpia** |
| Seguridad estática (`bandit`) | **limpia** |
| Cobertura del dominio (`coverage`) | **77 %**, con umbral exigido de 70 % |
| Comparación visual automática | **8 pantallas sin diferencias** |
| Contrastes de color | **18 pares aprobados** |
| Migraciones y base | **27 migraciones**, `integrity_check` = `ok` |
| Rendimiento con 30 pacientes y **6.000 resultados** | censo 1,2 ms · visita 6,9 ms · imprimir censo 132 ms |
| Ejecutable | **Ronda.exe, 9 MB**, ejecutado y comprobado |

Ninguna cifra se copió: todas salieron de ejecutar los comandos ese día.

---

## 2. Los defectos del informe anterior, cerrados

### Encontrados por el recorrido clínico

1. **Guardar una indicación recargaba la ficha entera** y podía perder el guardado
   siguiente. Cerrado: estado en memoria y refresco parcial. La etapa bajó de 3,9 s a 1,5 s.
2. **Los avisos se apilaban hasta tapar media pantalla.** Cerrado: se conservan los tres
   últimos, y el que trae una acción para deshacer nunca se descarta.
3. **Guardar una indicación no avisaba nada.** Cerrado: la etiqueta se marca un segundo.

### Encontrados por las herramientas nuevas

4. **56 `assert` comprobando invariantes en el código de dominio.** Python los descarta con
   `-O`: en esa configuración un valor nulo seguía viaje y el error aparecía mucho más
   lejos, sin relación visible con su causa. Cerrado: `ensure_present` falla en el sitio y
   nombra lo que faltaba, con una prueba que impide que vuelvan.
5. **Un nombre de tabla interpolado en SQL.** Se llamaba con dos literales, pero nada lo
   garantizaba. Cerrado: lista blanca con su prueba.
6. **Tres `raise` dentro de `except` sin encadenar**, una variable desempacada sin usar, un
   `try/except/pass`, dos `if` anidados y una concatenación de tuplas. Cerrados.
7. **El reparto en capas de CSS rompió la aplicación entera** en el primer intento: un
   marcador BOM quedó dentro de la primera capa y la invalidó. **La comparación visual
   —escrita una hora antes— lo detectó en una ejecución.** Cerrado, con prueba.
8. **El primer ejecutable arrancaba y respondía 500 a todo:** bajo PyInstaller `__file__`
   apunta dentro de la carpeta temporal y la base quedaba con una sola tabla. Cerrado.

### Las cuatro fricciones del flujo

| Fricción | Estado |
| --- | --- |
| Registrar un examen costaba 4,3 interacciones | **Cerrada.** El panel se ofrece primero: la etapa bajó de 13 a 7 interacciones |
| El antibiótico vivía en dos sitios | **Cerrada.** La visita dice qué falta y la hoja ofrece registrar el curso con el fármaco ya escrito |
| El ingreso clínico son 12 interacciones | Abierta, y es inherente: es el ingreso |
| Las alergias exigen elegir estado antes de escribir | Abierta a propósito: distingue «no registrado» de «niega», y eso es correcto |

---

## 3. Las seis debilidades estructurales

| Debilidad | Estado |
| --- | --- |
| 1. `app.js` con 3.800 líneas | **Cerrada.** 75 líneas que arrancan, y doce módulos por dominio. Sin compilación ni dependencias |
| 2. `server.py` enrutaba por prefijo y sufijo | **Cerrada.** Comparación por forma completa; cero rutas por prefijo, con prueba de que un camino más profundo ya no entra donde no debe |
| 3. `styles.css` sin capas | **Cerrada.** `base`, `componentes`, `vistas`, `adaptacion` |
| 4. Dos fuentes para el tratamiento | **Cerrada como deuda visible:** siguen siendo dos registros, pero ya no hay que escribir dos veces y la visita dice exactamente qué falta |
| 5. El renderizado reconstruye la ficha entera | **Mitigada.** Conserva desplazamiento y foco; las indicaciones ya no la reconstruyen |
| 6. Sin pruebas de rendimiento con volumen | **Cerrada.** 6.000 resultados medidos, y cuatro pruebas con umbrales dentro de la suite |

### Lo que sigue siendo fuerte

Cero dependencias en tiempo de ejecución. Un módulo por dominio con la misma forma.
Versión optimista en todo lo que se corrige. Auditoría en la misma transacción que el
cambio. Migraciones con reversa probada. Y pruebas que prueban decisiones, no
implementación: la división del cliente en doce módulos no obligó a cambiar ni una.

---

## 4. Seguridad

Los cinco riesgos declarados en la primera edición:

| Riesgo | Estado |
| --- | --- |
| 1. Base sin cifrar en reposo | Abierto y declarado. Solo datos ficticios. Para datos reales, cifrado de disco como requisito. El ejecutable deja la base a la vista, junto al .exe, para que sea evidente cuál es el archivo |
| 2. Acceso local sin contraseña | Abierto y deliberado. Exige una variable de entorno explícita y la pantalla lo declara siempre |
| 3. **Sin bloqueo por inactividad** | **Cerrado.** A los 30 minutos la sesión deja de resolver. No borra nada: el usuario vuelve a entrar y su trabajo sigue ahí |
| 4. **Sin límite de intentos de contraseña** | **Cerrado.** Cinco intentos, bloqueo temporal, y el mensaje no revela si el correo existe |
| 5. Exportación sin cifrar | Abierto y declarado en pantalla |

Y lo que ya estaba bien sigue comprobado en cada ejecución, ahora por dos herramientas
independientes: contraseñas con `scrypt`, sesiones como digest, CSRF en toda mutación,
origen validado, cero SQL con datos interpolados, cero interpolación directa en
`innerHTML`, CSP sin `unsafe-inline`, aislamiento por equipo probado módulo a módulo
—incluidos los tres nuevos— y auditoría de cada cambio material.

---

## 5. Las herramientas, todas en uso

| Herramienta | Qué hace hoy |
| --- | --- |
| `ruff` | Errores reales, orden, trampas conocidas y reglas de seguridad. Limpio |
| `bandit` | Segunda revisión de seguridad con otro criterio. Limpio |
| `coverage` | 77 % del dominio, con umbral de 70 % que ya se exige |
| Comparación visual | Ocho pantallas con referencia. **Detectó dos roturas reales el mismo día** |
| Integración continua | `.github/workflows/comprobaciones.yml`, lista para el día que haya remoto |
| `PyInstaller` | `Ronda.exe` de 9 MB, sin Python instalado |
| Marco de Playwright | **No adoptado, y es una decisión.** Los recorridos propios ya dan lo que hacía falta —reintentos no, pero sí capturas, medición de interacciones y comparación visual— y migrarlos cambiaría cinco guiones que funcionan por una dependencia más. Se revisará si los recorridos crecen |

Todo esto se ejecuta con `PROBAR_RONDA.cmd`, que pasó de cinco pasos a siete.

---

## 6. Estado por plataforma

### Computador

**Listo:** todo lo anterior, más indicaciones, algoritmos, cálculos pareados, traspaso
completo —exportar **e importar**—, configuración con subpáginas, y el ejecutable.

**Falta:** H5 —la instantánea del SOAP no refleja una suspensión de tratamiento
consultada—, y decidir si el tratamiento estructurado y las indicaciones se funden en uno.

### Teléfono

**Cerrado hoy:** la barra inferior volvió a responder con la ficha abierta —era el fallo
más molesto— y las pestañas del paciente dejaron de ocupar un cuarto de la pantalla.

**Falta:** gestos —deslizar para cerrar la ficha sería lo natural— y modo sin conexión
real: el service worker guarda la aplicación, no los datos.

---

## 7. Lo que recomiendo hacer ahora

Los cinco puntos de la primera edición están hechos. Lo que queda, en orden:

1. **Probar el piloto cuatro días con casos ficticios.** Es el único hallazgo que ya no
   puede venir de una herramienta: cuánto se tarda de verdad, qué se olvida, qué estorba.
2. **Decidir el tratamiento**: si las indicaciones absorben el registro estructurado o
   siguen separados con el puente actual. Es una decisión de producto, no técnica.
3. **H5**, que es el último contrato clínico abierto.
4. **Gestos en teléfono** y modo sin conexión real, si el piloto muestra que se usa en la
   sala y no solo en el computador.
5. **Subir el umbral de cobertura** del 70 % actual conforme suba el 77 % real.

Después de eso, y con el piloto corrido, la aplicación está en forma beta: funcional y
corrigiendo detalles.
