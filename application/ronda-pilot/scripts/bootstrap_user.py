import sys
from argparse import ArgumentParser
from getpass import getpass
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from wardos.bootstrap import bootstrap_individual_pilot
from wardos.config import AppConfig, load_env_file
from wardos.database import Database


def main() -> None:
    parser = ArgumentParser(description="Crea el usuario del piloto individual de Ronda")
    parser.add_argument("--email", required=True, help="Correo ficticio o de acceso al piloto")
    parser.add_argument("--name", required=True, help="Nombre visible del usuario")
    args = parser.parse_args()

    password = getpass("Contraseña (mínimo 12 caracteres): ")
    confirmation = getpass("Repite la contraseña: ")
    if password != confirmation:
        raise SystemExit("Las contraseñas no coinciden")

    load_env_file(PROJECT_ROOT / ".env")
    config = AppConfig.from_environment(PROJECT_ROOT)
    database = Database(config.database_path)
    database.migrate(config.migrations_dir)
    result = bootstrap_individual_pilot(
        database,
        email=args.email,
        display_name=args.name,
        password=password,
    )
    print("Usuario individual creado correctamente.")
    print(f"Equipo: {result['team_id']}")
    print("No compartas la contraseña ni ingreses pacientes reales.")


if __name__ == "__main__":
    main()

