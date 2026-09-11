"""Revisión estática y cobertura: lo que se puede comprobar sin ejecutar la aplicación.

    py -3.12 scripts/check_quality.py [--cobertura-minima 70]

Herramientas, todas de desarrollo: nunca viajan con la aplicación (ADR-005).

  · ruff   — errores reales, importaciones muertas, orden, trampas conocidas y seguridad.
  · bandit — segunda revisión de seguridad, con otro criterio que el de ruff.
  · coverage — qué ramas del dominio no prueba nadie.

Si falta alguna, el guion lo dice y cómo instalarla, en vez de fallar con un rastro.
"""
from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]


def ejecutar(titulo: str, comando: list[str]) -> bool:
    print(f"\n=== {titulo} ===")
    resultado = subprocess.run(comando, cwd=PROJECT_ROOT)
    if resultado.returncode == 0:
        print(f"OK · {titulo}")
        return True
    print(f"FALLO · {titulo}")
    return False


def herramienta_disponible(modulo: str) -> bool:
    return subprocess.run(
        [sys.executable, "-m", modulo, "--version"],
        cwd=PROJECT_ROOT, capture_output=True,
    ).returncode == 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cobertura-minima", type=int, default=70)
    argumentos = parser.parse_args()

    faltantes = [m for m in ("ruff", "bandit", "coverage") if not herramienta_disponible(m)]
    if faltantes:
        print("Faltan herramientas de desarrollo: " + ", ".join(faltantes))
        print(f"Instálalas con:  {Path(sys.executable).name} -m pip install " + " ".join(faltantes))
        return 2

    pasos = [
        ("Ruff · errores, orden y seguridad", [sys.executable, "-m", "ruff", "check", "."]),
        ("Bandit · segunda revisión de seguridad",
         [sys.executable, "-m", "bandit", "-c", "pyproject.toml", "-r", "src", "-q"]),
        ("Cobertura · ejecutando la suite",
         [sys.executable, "-m", "coverage", "run", "-m", "unittest", "discover", "-s", "tests", "-q"]),
        ("Cobertura · informe",
         [sys.executable, "-m", "coverage", "report", f"--fail-under={argumentos.cobertura_minima}"]),
    ]
    fallidos = [titulo for titulo, comando in pasos if not ejecutar(titulo, comando)]

    print("\n" + "=" * 60)
    if fallidos:
        print("Revisión con hallazgos: " + " · ".join(fallidos))
        return 1
    print("Revisión estática y cobertura: todo en verde.")
    print("Esto no reemplaza las pruebas de navegador ni la revisión clínica.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
