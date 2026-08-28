# Respaldo WardOS — 27-08-2026

Respaldo local del piloto **exclusivamente ficticio** posterior al incremento adaptativo y al registro estructurado de tratamiento hospitalario.

## Archivos

- `wardos-pilot-0.9.0-adaptive-20260827.zip`: código, migraciones, pruebas y documentación ejecutable; excluye la carpeta activa `data`.
  - SHA-256: `13AC5097F49A36614C3552083CAAA80015C884624622F6E0F7A35390149CB036`
  - 126 entradas verificadas; contiene `public/app.js` y `migrations/015_current_hospital_treatments.sql`.
- `wardos-night-qa-20260827.sqlite3`: base de simulación del caso `PIL-ADAPT-01`.
  - SHA-256: `E6412D8025C98D740A881DE10FA1CDEC9B4342D599208E42D81B0DADF30F8544`
  - 15 migraciones aplicadas; `PRAGMA integrity_check = ok`.

## Estado comprobado antes del respaldo

- 113 pruebas automáticas aprobadas.
- Respaldo, corrupción simulada y restauración: `PASS`.
- Interfaz validada en 1440 × 1024 y 390 × 844 px sin desbordamiento horizontal.
- La base contiene únicamente usuarios y pacientes ficticios del entorno QA.

Este respaldo no autoriza el uso de datos reales ni constituye una versión asistencial.
