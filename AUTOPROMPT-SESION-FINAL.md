# Autoprompt — sesión larga para cerrar Ronda

> Documento autocontenido. Quien lo lea no necesita la conversación previa.
> Escrito el 10 de septiembre de 2026, tras una sesión en la que el diseño se aplicó
> mal y el proyecto quedó desordenado. Lee primero la sección 1: explica qué salió
> mal, y esa es la razón de existir de este plan.

---

## 1. Qué salió mal y no debe repetirse

Jorge aprobó una dirección visual concreta en un lienzo de Claude Design. En vez de
implementarla como sistema, se aplicó **como una serie de parches incrementales sobre
`public/styles.css`**, un archivo de ~1.600 líneas construido para una estructura
anterior. El resultado:

- La aplicación «sigue viéndose igual» porque los cambios tocaron lo silencioso
  (color, bordes, gris de la ausencia) y no lo estructural.
- Cuando por fin se tocó lo estructural, se hizo con reglas nuevas encima de reglas
  viejas: el censo permanente a 1280 px deja la ficha en 714 px, demasiado angosta
  para su propio contenido de dos columnas, y las tarjetas del censo no fueron
  diseñadas para 322 px.
- Se revirtió el bloque A (foco completo) sin avisar previamente, creando una
  contradicción entre dos decisiones ambas aprobadas.
- Las pruebas siguieron en verde todo el tiempo. **Las pruebas automatizadas no
  detectan que algo se ve mal.** Esa fue la brecha.

**Regla que gobierna esta sesión:** ningún cambio visual se da por hecho sin una
captura de pantalla comparada contra su mesa de trabajo del lienzo. La suite verde es
condición necesaria, nunca suficiente.

**Lo que sí funcionó y no se toca:** todo el trabajo funcional de esa sesión está sano
y probado — renombre a Ronda, refresco acotado por dominio, protección de borradores,
hoja impresa (H4), Configuración global (bloque B), Procedimientos (E), jerarquía de
la ficha (D), y el arreglo del servidor que perdía el 403 al no drenar el cuerpo.

---

## 2. Punto de partida verificado

```text
Bóveda:      C:\Users\jorge\Desktop\Ronda
Aplicación:  C:\Users\jorge\Desktop\Ronda\application\ronda-pilot
Rama:        main · último commit c15e34d
Producto:    Ronda 0.9.0 · datos exclusivamente ficticios
```

Compuertas al iniciar (ejecútalas, no las asumas):

```powershell
py -3.12 -m compileall -q src scripts tests
py -3.12 -m unittest discover -s tests -q
py -3.12 scripts/browser_checks.py
py -3.12 scripts/browser_checks.py --local-access
py -3.12 scripts/check_contrast.py
```

Última ejecución conocida: 155 internas, 60 pasos de navegador, 2 de acceso directo,
14 pares de contraste, 22 migraciones, integridad `ok`. Node 24.19.0 y Playwright
1.62.1 instalados; `PROBAR_RONDA.cmd` corre las cuatro compuertas de un doble clic.

Lee `ESTADO-VIGENTE.md` antes que cualquier informe fechado.

---

## 3. Orden de trabajo

### Fase 1 — Diseñar el sistema completo antes de tocar CSS

Usa **Claude Design**. Un solo lienzo, tres páginas: **Escritorio**, **Teléfono**,
**Fundamentos**. No empieces a implementar hasta que Jorge apruebe este lienzo.

Mesas de trabajo obligatorias, cada una en sus dos tamaños:

| Pantalla | Escritorio | Teléfono |
| --- | --- | --- |
| Censo | 1440 × 900 | 390 × 844 |
| Ficha · Ingreso clínico | 1440 × 900 | 390 × 844 |
| Ficha · Evolucionar | 1440 × 900 | 390 × 844 |
| Ficha · Procedimientos | 1440 × 900 | 390 × 844 |
| Modo visita | 1440 × 900 | 390 × 844 |
| Laboratorio · captura | 1440 × 900 | 390 × 844 |
| Configuración | 1440 × 900 | 390 × 844 |
| Pendientes | 1440 × 900 | 390 × 844 |

Diseña a **1440**, no a 1280: es el tamaño real del monitor de Jorge y el que usan las
pruebas de navegador. Comprueba que la ficha tenga ancho suficiente **con el censo al
lado** antes de proponer dos columnas.

La página **Fundamentos** debe fijar, con valores exactos: escala tipográfica con
tracking por tamaño, escala de espaciado, radios, sombras, alturas de control,
estados (reposo, hover, presionado, foco, deshabilitado), y la regla de color —
un acento, ámbar solo para estado clínico en evaluación, rojo solo para alergia
conocida, pendiente crítico y urgencia, gris para toda ausencia de datos.

Toma los valores del `public/styles.css` actual como punto de partida y decide
explícitamente cuáles cambian. No inventes una paleta nueva.

### Fase 2 — Reconstruir la capa visual, no parchearla

Con el lienzo aprobado:

1. Reescribe `public/styles.css` **por secciones completas**, de arriba abajo,
   contra los Fundamentos. No añadas reglas nuevas encima de las viejas: sustituye
   el bloque entero de cada componente.
2. Conserva íntegras las clases funcionales que ya existen y sus nombres: las pruebas
   estáticas y de navegador dependen de ellos. Cambiar un nombre de clase sin
   actualizar su prueba es un error, no una mejora.
3. Después de cada sección, captura escritorio y teléfono y compara contra su mesa.
   Si no coincide, corrige antes de seguir. **Una sección por commit.**
4. Sube la versión de caché de `service-worker.js` y su prueba en cada commit que
   toque `public/`.

### Fase 3 — Resolver la contradicción de la ficha

El bloque A escondía el censo; el lienzo aprobado lo devuelve. Ambas decisiones son
de Jorge. En la Fase 1 el lienzo debe mostrar **una sola** respuesta y esa gana. Deja
la decisión escrita en `ESTADO-VIGENTE.md` con su fecha, y ajusta o retira la prueba
`test_wide_desktop_keeps_the_census_beside_the_patient_record` según corresponda.

### Fase 4 — Dejar el piloto operativo

Esto es lo que realmente bloquea los cuatro días de prueba:

1. **Catálogo de exámenes.** La base de Jorge tiene **cero** exámenes. Sin catálogo no
   se puede registrar un laboratorio el día 1. Pregúntale cuáles usa y créalos con él;
   no inventes una lista clínica.
2. **Dos casos ficticios sembrados**, uno urgente y uno electivo, con continuidad de
   varios días, según `📁 99. Lab\Piloto individual longitudinal - Ronda 1`.
3. **Ciclo completo de una jornada**, recorrido a mano como lo hará Jorge: abrir
   censo, preparar visita, evolucionar, registrar laboratorio, cerrar pendientes,
   imprimir la hoja.
4. **Respaldo y restauración probados** contra una copia de su base, con
   `scripts/backup_restore_drill.py`.
5. **Guía breve de los 4 días**: qué registrar cada día, qué observar, dónde anotar.

### Fase 5 — Cierre

Actualiza `ESTADO-VIGENTE.md` con números reales y deja el servidor corriendo.

---

## 4. Fuera de alcance de esta sesión

- **Traspaso exportar/importar.** No hace falta para un piloto individual de cuatro
  días. Queda para después.
- **Perfiles de captura de líquido pleural, ascítico y LCR.** El mecanismo existe
  (son plantillas de panel), pero la lista de exámenes de cada uno es contenido
  clínico: requiere decisión de Jorge con fuente y fecha de revisión.
- **Teléfono físico.** Decisión de Jorge del 10-09: primero el computador al 100 %.
  Los 30 pasos a 390 × 844 se mantienen verdes, pero no se prueba en un aparato.
- **H5** — trazabilidad de la suspensión en la instantánea del SOAP.
- Cualquier uso con datos reales, nube, colaboración o integración hospitalaria.

---

## 5. Límites clínicos y de seguridad que no cambian

Ronda no diagnostica, prescribe, firma, aprueba ni ejecuta conductas. No reemplaza la
ficha clínica oficial. El plan escrito por el profesional permanece separado de toda
sugerencia. El SOAP se compone solo desde datos ingresados o confirmados. La ausencia
de datos se muestra como ausencia, nunca se rellena por inferencia. Solo casos
ficticios y no identificables.

No edites `data/wardos.sqlite3` a mano. Respalda antes de cualquier migración. No
publiques ni versiones `.env`, bases, respaldos ni el identificador de acceso directo
local. No abras el servidor a la red.

Los identificadores internos conservan el nombre anterior a propósito: el paquete
Python `wardos`, las variables `WARDOS_*` y `wardos.sqlite3`. Renombrarlos obligaría a
reescribir la configuración de Jorge y arriesgaría su base sin que se vea nada.

---

## 6. Cómo trabajar

- Incrementos cerrados: cada tramo sale con su prueba, su captura comparada, su
  documentación y su commit. No acumules cambios sin verificar.
- Nunca repitas un número de pruebas leído en un documento: ejecútalas.
- No declares que Ronda es apto para pacientes reales ni que no tiene errores.
- Si una decisión de Jorge contradice una decisión anterior ya implementada,
  **dilo antes de implementarla**, no después.
- Si algo se ve mal, dilo aunque las pruebas pasen.

## 7. Preguntas para Jorge, al final y sin detener el trabajo

1. ¿Qué exámenes de laboratorio usas a diario? Son necesarios para el día 1 del piloto.
2. Con el censo al lado, ¿prefieres la ficha a 1440 con dos columnas, o el foco
   completo del bloque A y el censo solo a un clic?
3. ¿Los cuatro días del piloto los corres sobre tu base actual o sobre una base de
   demostración limpia?
