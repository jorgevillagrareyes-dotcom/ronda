# Reporte de sesión — 11 de septiembre de 2026

> Antecedente fechado. El estado vigente del proyecto vive en [[ESTADO-VIGENTE]].

## 1. Qué se hizo en esta sesión

**La hoja impresa nunca había tenido estilo.** No es que se viera fea: se imprimía como
texto plano. La política de seguridad declara `style-src 'self'`, que bloquea el estilo
incrustado, y la hoja llevaba todo su diseño dentro de un `<style>`. El navegador lo
descartaba en silencio. Las pruebas no podían verlo porque comprobaban la cadena de texto,
que sí contenía el CSS. Se descubrió al abrir la hoja y mirarla: `document.styleSheets`
tenía cero hojas con una etiqueta de 4.207 caracteres presente.

El estilo pasó a `public/print.css`, servido como archivo. La política no se tocó.

Mirando el PDF aparecieron tres defectos más, dos de ellos clínicos:

1. La banda de alergias decía **«Sin registrar» aunque el episodio tuviera una alergia
   documentada**. Leía un campo que el resumen de composición nunca trajo. Decir «sin
   registrar» sobre una alergia conocida es peor que no imprimir nada.
2. Las fechas salían como marcas ISO (`2026-08-14T06:30:00+00:00`). En papel se leen
   `14-08-2026 06:30`.
3. El laboratorio iba en orden arbitrario. Ahora va por grupo clínico, el mismo orden que
   en Modo visita, para que se busque en el mismo sitio en pantalla y en papel.

Y dos de paginación, que solo se ven imprimiendo de verdad: media página quedaba en blanco
porque ninguna sección podía partirse, y el pie se pintaba encima del texto en la segunda
hoja. La hoja es ahora una tabla —lo único que el navegador repite en cada página— así que
**el encabezado con el alias y el pie con la advertencia viajan en todas las páginas**.

**Ronda se abre como aplicación.** El acceso directo dejaba una ventana negra de consola
abierta detrás. Ahora `scripts/app.pyw` se ejecuta con `pythonw` —sin consola—, levanta el
servidor dentro del mismo proceso y abre una ventana propia de Edge en modo aplicación: sin
pestañas, sin barra de direcciones, con icono propio y tamaño recordado. Cerrar la ventana
detiene Ronda.

**Respaldo de verdad.** El ensayo existente comprobaba que restaurar funciona y después
borraba todo: no dejaba ninguna copia. `RESPALDAR_RONDA.cmd` deja ahora una copia
verificada en `application/backups`.

---

## 2. Tareas pendientes, en orden

**Antes de la prueba con pacientes ficticios:**

1. Sacar una copia del respaldo a un pendrive o a la nube. Una copia en el mismo disco no
   es un respaldo, y el repositorio no tiene remoto.
2. Abrir Ronda con el acceso directo y **hacer una ronda completa de prueba** con un caso
   inventado, de principio a fin, incluida la impresión. Media hora.
3. Decidir si el acceso sin contraseña se queda (ver seguridad, punto 5).

**Bloques de producto todavía abiertos:**

4. **G · Estilo visual.** Es lo que falta de verdad. El plan es reconstruir
   `public/styles.css` sección por sección contra su mesa del lienzo, una sección por
   commit, cada una comparada con una captura. No más parches sobre una hoja de 1.700
   líneas escrita para otra estructura: eso es exactamente lo que produjo el «sigue
   estando igual que siempre».
5. **Traspaso exportar/importar.** Paquete validado, con vista previa, transaccional.
6. **H5.** La instantánea de fuentes del SOAP agrega la fila base del tratamiento, no la
   suspensión consultada.
7. **Perfiles de líquido pleural, ascítico y LCR.** No es programación: es contenido
   clínico y necesita tu decisión con su fuente y fecha de revisión.
8. Compactar objetivos, plan y tratamiento en la ficha.

**Después del piloto:** teléfono físico, que exige decidir alojamiento HTTPS.

---

## 3. Porcentaje de avance y fase

| Dimensión | Avance | Base |
| --- | --- | --- |
| Funcionalidad del piloto en computador | ~95 % | Bloques A, B, D, E, F y H cerrados; C casi |
| Diseño visual aplicado | ~60 % | Fundamentos y lienzo listos; falta aplicar sección por sección |
| Verificación | alta | 161 pruebas internas, 60 pasos de navegador, hoja impresa comprobada |
| Producto completo (con traspaso y teléfono) | ~75 % | Faltan traspaso y la fase de teléfono entera |

**Fase actual: cierre del piloto de computador.** No es construcción de funciones nuevas;
es aplicar el diseño acordado y afinar detalles.

**¿Cuánto falta para la beta?** Depende de qué llames beta:

- **Beta usable por ti, esta semana: ya está.** Puedes correr los cuatro días mañana. Lo
  que hay funciona de punta a punta y está verificado. Falta solo que se vea como
  acordamos.
- **Beta presentable a un colega: una sesión larga de diseño**, el bloque G completo.
- **Beta que otra persona instale y use sin ti: bastante más.** Hoy depende de que exista
  Python 3.12 y Edge en el computador, no hay instalador, y no hay traspaso ni colaboración.

---

## 4. Dónde se escribe el código y dónde se guarda todo

Todo vive en **`C:\Users\jorge\Desktop\Ronda`**, que es a la vez la bóveda de Obsidian y el
repositorio git. Son la misma carpeta.

- **En Obsidian se escriben las notas**, los 168 archivos `.md`: estado, decisiones,
  reportes, fichas clínicas. Eso sí lo ves y lo editas en Obsidian.
- **El código no se escribe en Obsidian.** Son 48 archivos `.py` más HTML, CSS y
  JavaScript en `application/ronda-pilot`, dentro de esa misma carpeta. Obsidian los ignora
  porque no son `.md`. Se editan con herramientas de código.
- **El historial es git**, 46 commits en la rama `main`, **sin remoto**: no hay copia en
  GitHub ni en ningún otro servidor. Esa es la fragilidad más concreta del proyecto hoy.
- **Los datos del piloto** están en `application/ronda-pilot/data/wardos.sqlite3`, fuera
  del control de versiones y fuera de la bóveda sincronizable.

---

## 5. Revisión de seguridad

El detalle completo quedó en [[ESTADO-VIGENTE]], sección 8. En resumen:

**Está bien resuelto:** escucha solo en loopback y rechaza `Host` ajenos, lo que cierra el
reenlace de DNS; contraseñas con scrypt y hash señuelo para no delatar cuentas; cookie
`HttpOnly` + `SameSite=Strict` con token CSRF comparado en tiempo constante; política de
contenido sin `unsafe-inline`; SQL siempre parametrizado y acotado al equipo; auditoría en
la misma transacción que cada cambio; y la aplicación **se niega a arrancar en modo
producción**, que es el control más fuerte contra un uso asistencial accidental.

**Tres riesgos con nombre:**

1. **Acceso sin contraseña.** Tu `.env` tiene `WARDOS_LOCAL_PILOT_USER_ID`: quien tenga el
   computador desbloqueado abre Ronda y ve el censo. Es deliberado —quita fricción para
   medir el tiempo de preparación— y exige loopback, pero es una decisión que conviene que
   tomes a conciencia. Para desactivarlo, borra esa línea.
2. **La base no está cifrada.** Es un archivo legible por cualquiera con acceso a tu perfil
   de Windows. Aceptable con casos ficticios; deja de serlo el día que alguien escriba un
   dato real.
3. **Una sola copia.** Ver punto 1 de las tareas pendientes.

No encontré inyección SQL, escape de rutas en archivos estáticos, ni secretos en el
repositorio.

---

## 6. Evaluación de la posibilidad de uso

**Lo que juega a favor.** El alcance está bien elegido: Ronda no intenta ser una ficha
clínica, sino la preparación de la visita, que es exactamente la tarea que hoy se hace en
papel suelto y de memoria. La separación entre lo que escribe el profesional y lo que
sugiere el sistema está sostenida en el código y en la hoja impresa, no solo en el
discurso. Y la hoja impresa es probablemente la puerta de entrada real: es lo que un
colega puede recibir en la mano sin instalar nada.

**Lo que juega en contra, honestamente.** El costo de entrada es cargar los datos. En un
día de trabajo real, escribir un ingreso completo compite con el tiempo que la herramienta
promete ahorrar. Esa es la hipótesis que los cuatro días tienen que medir: **si preparar la
visita del día 2 en adelante toma menos que hacerlo como lo haces hoy**. Si el día 1 pesa
demasiado, el uso real dependerá de importar datos desde otra parte, que hoy no existe.

**Qué medir en el piloto**, y conviene anotarlo en papel cada día: cuántos minutos toma
cargar un paciente nuevo; cuántos toma preparar la visita del día siguiente; cuántas veces
consultaste la hoja impresa durante la visita; y qué buscaste que no estuviera.

**Dónde sí veo uso inmediato:** tú, en tu rotación, para no perder pendientes entre turnos.
**Dónde todavía no:** cualquier uso compartido con otro profesional, porque el traspaso no
existe y no hay colaboración real. **Dónde no debe usarse:** con datos de pacientes reales,
por las tres razones de la sección anterior y porque la aplicación está explícitamente
construida para negarse.
