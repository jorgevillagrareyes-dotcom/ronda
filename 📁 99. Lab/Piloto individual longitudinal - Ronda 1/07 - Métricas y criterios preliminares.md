# Métricas y criterios preliminares

**Versión:** 1.0  
**Fecha:** 11-08-2026  
**Estado:** Propuesta exploratoria; no validada

> [!important] Interpretación
> Tres casos y un usuario no permiten inferencia estadística ni demostrar eficacia clínica. Los umbrales sirven para encontrar problemas de producto y priorizar una segunda ronda.

## Métricas principales

| Métrica | Cálculo | Señal aceptable propuesta | Señal de alerta propuesta | Limitación |
|---|---|---|---|---|
| Creación mínima | Mediana inicio→paciente visible | ≤2 min | >3 min o error de herencia | Solo 3 ingresos |
| Ingreso basal completo | Mediana transcripción basal | ≤12 min | >15 min o abandono | Complejidad desigual |
| Evolución diaria | Mediana abrir→confirmar | ≤8 min | >12 min repetido | Usuario conoce producto |
| Revisión SOAP | Mediana aparición→guardado revisado | ≤3 min | >5 min o reescritura repetida | Texto variable |
| Preparación de visita | Mediana abrir→declararse listo | ≤3 min | >5 min | Casos sintéticos |
| Integridad de visita | Elementos correctos / aplicables | ≥90% | <80% o falta un pendiente crítico | Checklist preparado |
| Pendientes olvidados | Número no recuperado cuando aplicaba | 0 olvidados; ≤1 casi olvidado | ≥1 olvidado | Pocos pendientes |
| Errores de paciente/fecha/unidad | Recuento | 0 | Cualquier evento | No estima tasa real |
| Calidad SOAP | Mediana global 1–5 | ≥4 | ≤2 o invención | Evaluador=usuario |
| Correcciones sustantivas | SOAP con corrección / total | ≤25% | >50% | Solo 11 SOAP |
| Carga cognitiva | Mediana 1–5 | ≤3 | ≥4 repetido | Autorreporte |
| Utilidad de Modo visita | Mediana 1–5 | ≥4 | ≤2 | Expectativa del fundador |

## Métricas de seguridad descriptivas

- Mezcla de datos entre pacientes: objetivo 0; cualquier evento es P0.
- Pérdida de datos confirmados: objetivo 0; cualquier evento es P0.
- Hallazgo inventado por SOAP: objetivo 0; cualquier evento es P1 y activa revisión.
- Sugerencia confundida con plan humano: objetivo 0; cualquier evento es P1.
- Tarea vencida que desaparece: objetivo 0; P1.
- Interconsulta `entregada` presentada como `respondida`: objetivo 0; P1.

## Resumen recomendado

Reportar por dispositivo:

- número de eventos válidos y contaminados;
- mediana y rango de cada tiempo;
- errores por categoría;
- SOAP con corrección sustantiva;
- checklist de visita por caso/día;
- carga y utilidad con rango;
- criterios de interrupción;
- citas breves de Jorge, separadas de interpretaciones.

## Reglas

- No mezclar escritorio y celular.
- No reemplazar un dato faltante por cero.
- Un evento interrumpido puede conservarse, pero se analiza aparte.
- Una mejora entre días puede ser efecto de aprendizaje; no atribuirla solo al producto.
- Un aumento inicial de pendientes visibles puede indicar mejor detección, no peor desempeño.

## Plantilla de consolidación

| Métrica | N válido | Mediana/recuento | Rango | Umbral | Interpretación exploratoria |
|---|---:|---:|---:|---|---|
| Creación mínima | | | | | |
| Ingreso basal | | | | | |
| Evolución | | | | | |
| Revisión SOAP | | | | | |
| Preparación visita | | | | | |
| Integridad visita | | | | | |
| Pendientes olvidados | | | | | |
| Errores críticos | | | | | |
| Carga cognitiva | | | | | |
| Utilidad | | | | | |

