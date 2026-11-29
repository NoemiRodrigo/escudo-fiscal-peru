# Registro de incidencias de la fuente

**Estudiante:** Noemi Julia Rodrigo Quinto
**Código de matrícula:** 2024200521A
**Tema:** S10 · El escudo fiscal y su efecto sobre el costo de capital de las empresas peruanas
**Referencia:** numeral 2.4.3 de la consigna (sustitución de fuente por causa técnica documentada)

---

## Incidencia N.º 1: la API de datos abiertos de la SMV no responde

| Campo | Detalle |
|---|---|
| Fuente prevista | Superintendencia del Mercado de Valores (SMV), API de datos abiertos de información financiera |
| URL probada | https://mvnet.smv.gob.pe/SMV.OData.Api/api/InfFinanciera/SituacionFinancieraSMV?sEjercicio=2024&sPeriodo=1&sTipoInf=I |
| Origen de la URL | Plataforma Nacional de Datos Abiertos: https://www.datosabiertos.gob.pe/dataset/estado-de-situaci%C3%B3n-financiera-informaci%C3%B3n-financiera-de-empresas-supervisadas-por-la-smv |
| 1.er intento (script) | 2026-11-19 23:09 (hora de Lima), con `codigo/00_diagnostico_fuentes.py` |
| Resultado | `ConnectTimeout`: el servidor `mvnet.smv.gob.pe` no respondió en 30 segundos; no llegó a haber código HTTP. El `robots.txt` del mismo servidor tampoco respondió. Evidencia: `salidas/diagnostico_fuentes.txt` |
| 2.º intento (navegador) | 2026-11-19 23:30: `ERR_CONNECTION_TIMED_OUT` ("mvnet.smv.gob.pe ha tardado demasiado tiempo en responder") |
| Intentos posteriores | Antes de la extracción final, el servidor siguió sin responder o devolvió error 403, también desde otra conexión (datos móviles) |

## Solución: sustitución por la Bolsa de Valores de Lima (BVL)

| Campo | Detalle |
|---|---|
| Fuente sustituta | Bolsa de Valores de Lima, información financiera de emisores (https://www.bvl.com.pe/emisores/listado-emisores) |
| Vía de extracción | Raspado web programático (`codigo/02_scraping_web.py`): solicitudes POST al servicio de datos de la BVL, con pausas de 1,5 s entre solicitudes y User-Agent identificable |
| Por qué es equivalente | La BVL publica los mismos estados financieros que las emisoras presentan a la SMV, con el mismo plan de cuentas (por ejemplo, la cuenta 2D0402) |
| Verificación | Alicorp 2024-T4: las cifras extraídas coinciden con las que muestra la web de la BVL |
| Autorización del docente | Aprobada por el docente el 2026-11-25 |
| Estado | Cerrada: la base final usa la BVL como fuente de los estados financieros |
