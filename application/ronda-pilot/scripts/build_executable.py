"""Empaqueta Ronda como un ejecutable de Windows que no necesita Python instalado.

    py -3.12 scripts/build_executable.py

Deja `dist/Ronda.exe`. Se abre con doble clic, levanta el servidor dentro de su propio
proceso y muestra la interfaz en una ventana sin barra de direcciones ni pestañas.

QUÉ VA DENTRO Y QUÉ NO. Dentro viajan la interfaz (`public/`) y las migraciones, que no
cambian. La base de datos NO: PyInstaller descomprime lo incluido en una carpeta temporal
que se borra al cerrar, así que una base ahí desaparecería con los pacientes dentro. La
base vive junto al .exe, donde se ve, se respalda y se puede cifrar.

PyInstaller es la única dependencia del proyecto y es de empaquetado: no viaja dentro del
ejecutable como biblioteca, y la aplicación sigue sin dependencias en tiempo de ejecución
(ADR-005). Quien ejecute Ronda no instala nada.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    if sys.platform != "win32":
        print("Este empaquetado produce un ejecutable de Windows.")
        return 2
    try:
        import PyInstaller  # noqa: F401
    except ImportError:
        print("Falta PyInstaller, que es la herramienta de empaquetado.")
        print(f"Instálala con:  {Path(sys.executable).name} -m pip install pyinstaller")
        return 2

    icono = PROJECT_ROOT / "public" / "ronda.ico"
    separador = ";"  # Windows
    comando = [
        sys.executable, "-m", "PyInstaller",
        "--noconfirm", "--clean",
        "--name", "Ronda",
        # Un solo archivo: se copia a otro computador y funciona.
        "--onefile",
        # Sin consola: la ventana negra detrás de la aplicación era lo contrario de una
        # experiencia de escritorio. Los errores se avisan en un cuadro de diálogo.
        "--noconsole",
        f"--add-data={PROJECT_ROOT / 'public'}{separador}public",
        f"--add-data={PROJECT_ROOT / 'migrations'}{separador}migrations",
        "--paths", str(PROJECT_ROOT / "src"),
        # El servidor importa los módulos de dominio por nombre en tiempo de ejecución;
        # sin esto PyInstaller no los ve y el ejecutable arranca y falla al primer clic.
        *[argumento for modulo in (
            "audit", "bootstrap", "clinical", "composition", "config", "contingency",
            "continuity", "database", "evidence", "indications", "management",
            "perioperative", "repository", "security", "server", "transfer",
        ) for argumento in ("--hidden-import", f"wardos.{modulo}")],
        "--distpath", str(PROJECT_ROOT / "dist"),
        "--workpath", str(PROJECT_ROOT / "build"),
        "--specpath", str(PROJECT_ROOT / "build"),
    ]
    if icono.exists():
        comando.extend(["--icon", str(icono)])
    comando.append(str(PROJECT_ROOT / "scripts" / "app.pyw"))

    print("Empaquetando… esto tarda unos minutos la primera vez.\n")
    resultado = subprocess.run(comando, cwd=PROJECT_ROOT)
    if resultado.returncode != 0:
        print("\nEl empaquetado falló. El detalle está arriba.")
        return 1

    ejecutable = PROJECT_ROOT / "dist" / "Ronda.exe"
    if not ejecutable.exists():
        print("\nPyInstaller terminó sin errores pero no dejó el ejecutable.")
        return 1
    megas = ejecutable.stat().st_size / (1024 * 1024)
    print(f"\nListo: {ejecutable}  ({megas:.0f} MB)")
    print("\nLa base de datos se creará junto al ejecutable, en data\\wardos.sqlite3.")
    print("Ese archivo es el que hay que respaldar, y el que hay que cifrar si algún día")
    print("deja de tener solo pacientes ficticios.")
    shutil.rmtree(PROJECT_ROOT / "build", ignore_errors=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
