# El escudo fiscal y su efecto sobre el costo de capital de las empresas peruanas · sitio web

Sitio web estático que presenta el artículo de aplicación de **Finanzas I (055D) · Unidad II** de la
Universidad Nacional del Centro del Perú (UNCP).

| | |
|---|---|
| **Estudiante** | Noemi Julia Rodrigo Quinto (2024200521A) |
| **Docente** | Dr. Ciro Iván Machacuay Meza |
| **Facultad** | Facultad de Economía · Escuela Profesional de Economía · UNCP |

## Enlaces

| | |
|---|---|
| Página web (este repositorio) | https://noemirodrigo.github.io/escudo-fiscal-peru/ |
| Dashboard interactivo | https://noemirodrigo.github.io/dashboard-escudo-fiscal/ |
| Repositorio de datos y código | https://github.com/NoemiRodrigo/Finanzas1-u2-escudo-fiscal |

## Qué contiene

| Página | Contenido |
|---|---|
| `index.html` | Cifras clave, las tres partes de la entrega, hallazgos con gráficos animados, panel de resultados (20 emisoras, coeficientes y residuos), las cuatro figuras del artículo y el método. |
| `productos.html` | Artículo, Beamer y póster (ver o descargar) y galería de los 20 pósteres en español con enlace al DOI del artículo original. |
| `desarrollo.html` | Explorador de las plantillas LaTeX con ruta de navegación, resaltado de sintaxis y descarga. |
| `codigo.html` | Los cinco scripts de Python, las seis tablas de salidas, las figuras, los hashes SHA-256, los datos para descargar, el README de la base y un explorador de la carpeta. |

```
escudo-fiscal-peru/
├── index.html · productos.html · desarrollo.html · codigo.html
├── manifest.json          índice de archivos de entrega/ (lo usan los exploradores)
├── .nojekyll              para que GitHub Pages publique también los archivos que empiezan con punto
├── assets/
│   ├── css/estilos.css    estilos propios (modo oscuro y claro)
│   ├── js/                comun.js, graficos.js, explorador.js, productos.js, desarrollo.js, codigo.js
│   ├── data/              JSON de los gráficos (generados por scripts/generar_datos.py)
│   └── img/               portadas, miniaturas de pósteres, figuras, diagrama de flujo y logos
├── scripts/               scripts de Python que generan data/, img/ y manifest.json
└── entrega/               copia de la entrega (1_PRODUCTOS, 2_DESARROLLO, 3_BASE_DATOS_CODIGO)
```

La copia de `entrega/` no incluye `.venv`, archivos temporales `~$`, carpetas `respaldos` ni los artículos
en inglés y sus traducciones (`05_Articulos_en_ingles` y `06_Articulos_traducidos`), que solo forman parte
de la entrega al docente. Los pósteres enlazan cada artículo original por su DOI.

## Datos de los gráficos

Los gráficos no son imágenes: se dibujan en el navegador con D3 a partir de los JSON de `assets/data/`.
`scripts/generar_datos.py` los genera desde `datos_procesados_2024200521A.csv` y las tablas de `salidas/`, con los
mismos criterios de `04_analisis.py`: tasa efectiva y kd sin atípicos, ROA recortado en los percentiles 1 y 99 y
errores estándar agrupados por empresa (t con 19 grados de libertad). Al terminar comprueba que las cifras
coinciden con el artículo (WACC 6,91 % y 7,55 %, reducción 0,49 p. p., coeficientes 47,944 / 35,576 / 23,675).

Para regenerar todo (desde esta carpeta, con Python 3 y las librerías de `requirements.txt` de la entrega):

```
python scripts/generar_datos.py
python scripts/generar_imagenes.py      # necesita Poppler (pdftoppm y pdftocairo)
python scripts/generar_manifest.py
```

## Verlo en la computadora

Las páginas leen archivos JSON, así que no funcionan abriendo el HTML con doble clic. Desde esta carpeta:

```
python -m http.server 8000
```

y luego abrir http://localhost:8000 en el navegador.

## Tecnología

HTML estático, Tailwind CSS 4.1.13 (navegador), GSAP 3.13.0 con ScrollTrigger, D3 7.9.0, Prism 1.30.0 y
marked 15.0.12, todos desde jsDelivr con versión fija. Tipografías Nunito y JetBrains Mono (Google Fonts).
Respeta la preferencia de reducir movimiento, se navega con teclado y recuerda el modo claro u oscuro elegido.

## Fuentes de los datos

Bolsa de Valores de Lima (estados financieros), Yahoo Finance (precios y ^TNX) y BCRPData (EMBIG Perú e Índice
General BVL). Periodo 2013-T1 a 2025-T4; fecha de extracción: 20 de noviembre de 2026.
