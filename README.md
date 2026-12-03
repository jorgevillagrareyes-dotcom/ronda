# Ronda

Gestión del paciente hospitalizado para el internado: censo, ingreso, indicaciones,
laboratorio, evolución, modo visita y hoja impresa.

**Piloto con datos exclusivamente ficticios.** Ronda no diagnostica, no prescribe y no
reemplaza la ficha clínica oficial. No ingreses nombres, RUT, números de ficha ni ningún
dato identificable real.

Este repositorio es a la vez la bóveda de Obsidian del proyecto (las carpetas `📁`) y el
código de la aplicación (`application/ronda-pilot`).

## Correr Ronda en otro computador con Windows

1. **Instala Python 3.12** desde [python.org](https://www.python.org/downloads/). En el
   instalador marca *Add python.exe to PATH*. Para comprobarlo, en PowerShell:
   `py -3.12 --version` debe responder `Python 3.12…`.
2. **Instala Git** desde [git-scm.com](https://git-scm.com/download/win) y descarga el
   proyecto. Como el repositorio es privado, la primera vez se abre una ventana para
   iniciar sesión en GitHub:

   ```powershell
   git clone https://github.com/jorgevillagrareyes-dotcom/ronda.git
   ```

   Sin Git también sirve *Code → Download ZIP* desde GitHub, pero después no podrás
   traer los cambios con un comando.
3. **Abre Ronda:** en la carpeta `ronda\application\ronda-pilot`, doble clic en
   **`ABRIR_COMO_APP.cmd`**. Se abre en una ventana propia de Edge, que viene con Windows.
   Si prefieres verla en el navegador con una consola detrás, usa `INICIAR_RONDA.cmd`.
4. **Primera apertura:** crea tu nombre, correo y contraseña en la pantalla «Crea tu
   acceso». La base de datos se crea sola en `application\ronda-pilot\data`.

Para traer lo último antes de usarlo:

```powershell
git pull
```

## Lo que no viaja con el repositorio

Los **pacientes del piloto** no están en GitHub, a propósito: la base de datos, sus
respaldos y el archivo `.env` quedan fuera por `.gitignore`. Cada computador tiene su
propia base. Para llevar pacientes de uno a otro:

- **Un paciente:** ábrelo y, en *Más opciones*, usa *Exportar paciente*, y en el otro computador usa
  *Mi sala → Importar paciente*. Nunca sobrescribe a nadie: siempre crea un episodio nuevo.
- **Todo:** con Ronda cerrada, copia `application\ronda-pilot\data\wardos.sqlite3` a la
  misma carpeta del otro computador. Si no recuerdas la contraseña de esa base, usa
  `RESTABLECER_CONTRASENA.cmd`.

## Más

- Estado del proyecto: [`ESTADO-VIGENTE.md`](ESTADO-VIGENTE.md), la única fuente de estado.
- Instalación detallada, pruebas y estructura: [`application/ronda-pilot/README.md`](application/ronda-pilot/README.md).
- Las pruebas completas (`PROBAR_RONDA.cmd`) además necesitan Node 20 o superior y Edge.
