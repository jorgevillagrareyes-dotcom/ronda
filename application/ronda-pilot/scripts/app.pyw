"""Ronda como aplicación de escritorio: una ventana, sin consola y sin navegador visible.

La extensión .pyw hace que Windows la ejecute con pythonw.exe, que no abre consola. El
servidor vive dentro de este mismo proceso —no hay una ventana negra detrás— y la
interfaz se abre en una ventana de Edge en modo aplicación: sin pestañas, sin barra de
direcciones, con su propio icono en la barra de tareas.

Cerrar la ventana cierra Ronda. Si algo falla, el aviso aparece en un cuadro de diálogo:
sin consola, un error impreso no lo vería nadie.

    pythonw.exe scripts\\app.pyw     (o el acceso directo Ronda del escritorio)
"""
from __future__ import annotations

from pathlib import Path
import ctypes
import os
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request


def _raiz_de_archivos() -> Path:
    """Dónde están `public/` y `migrations/`.

    Como ejecutable, PyInstaller descomprime lo incluido en una carpeta temporal y deja su
    ruta en `sys._MEIPASS`; `__file__` apunta dentro de esa carpeta, así que subir un nivel
    lleva a un sitio sin migraciones. Eso hacía que el ejecutable arrancara con una base
    vacía y respondiera 500 al primer clic.
    """
    empaquetado = getattr(sys, "_MEIPASS", None)
    return Path(empaquetado) if empaquetado else Path(__file__).resolve().parents[1]


def _raiz_de_datos() -> Path:
    """Dónde vive lo que tiene que sobrevivir al cierre: la base y el perfil de la ventana."""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parents[1]


PROJECT_ROOT = _raiz_de_archivos()
DATOS_ROOT = _raiz_de_datos()
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.config import AppConfig, load_env_file, resolve_env_file  # noqa: E402
from wardos.server import RondaApplication, RondaHTTPServer  # noqa: E402


VENTANA = "--window-size=1440,960"


def aviso(mensaje: str) -> None:
    """0x10 es el icono de error; 0x40000 mantiene el cuadro sobre las demás ventanas."""
    ctypes.windll.user32.MessageBoxW(None, mensaje, "Ronda", 0x10 | 0x40000)


def responde(url: str, *, timeout: float = 2.0) -> bool:
    try:
        urllib.request.urlopen(url, timeout=timeout).read(1)
        return True
    except (urllib.error.URLError, OSError):
        return False


def edge() -> Path | None:
    for base in (os.environ.get("ProgramFiles(x86)"), os.environ.get("ProgramFiles")):
        if not base:
            continue
        candidate = Path(base) / "Microsoft" / "Edge" / "Application" / "msedge.exe"
        if candidate.is_file():
            return candidate
    return None


def main() -> int:
    load_env_file(resolve_env_file(DATOS_ROOT / ".env"))
    config = AppConfig.from_environment(PROJECT_ROOT)
    url = f"http://{config.host}:{config.port}/"

    server = None
    if not responde(url, timeout=1.0):
        # Una instancia ya abierta se reutiliza: dos servidores sobre la misma base
        # compiten por el archivo y no aportan nada.
        try:
            application = RondaApplication(config)
            server = RondaHTTPServer((config.host, config.port), application.handler_class())
        except OSError as error:
            aviso(f"Ronda no pudo ocupar el puerto {config.port}.\n\n{error}")
            return 1
        threading.Thread(target=server.serve_forever, daemon=True).start()
        for _ in range(40):
            if responde(url, timeout=0.5):
                break
            time.sleep(0.25)
        else:
            aviso("Ronda se inició pero no respondió a tiempo.")
            return 1

    navegador = edge()
    if not navegador:
        aviso(
            "No se encontró Microsoft Edge en este computador.\n\n"
            f"Ronda está funcionando: ábrelo en {url}"
        )
        return 1

    # Un perfil propio hace que la ventana sea de Ronda y no del navegador: icono propio
    # en la barra de tareas, y el tamaño y la posición se recuerdan entre sesiones.
    perfil = DATOS_ROOT / "data" / "ventana"
    perfil.mkdir(parents=True, exist_ok=True)
    ventana = subprocess.Popen([
        str(navegador), f"--app={url}", f"--user-data-dir={perfil}", VENTANA,
        "--no-first-run", "--no-default-browser-check",
    ])
    try:
        ventana.wait()
    finally:
        if server is not None:
            server.shutdown()
            server.server_close()
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except Exception as error:  # noqa: BLE001 - sin consola, el aviso es la única salida
        aviso(f"Ronda no pudo iniciarse.\n\n{type(error).__name__}: {error}")
        raise SystemExit(1)
