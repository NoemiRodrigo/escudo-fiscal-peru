/* codigo.js — Scripts con resaltado, tablas de salidas, hashes, descargas, README y explorador */
(function () {
  "use strict";
  const S = window.Sitio;
  const RAIZ = "entrega/3_BASE_DATOS_CODIGO_NOEMI_JULIA_RODRIGO_QUINTO";

  // Descripciones tomadas del artículo y del README de la entrega
  const SCRIPTS = [
    { paso: "Paso 0", titulo: "Diagnóstico de fuentes", archivo: "00_diagnostico_fuentes.py",
      texto: "Script de prueba: comprueba que cada fuente responde, qué permite su <code>robots.txt</code> y qué estructura tienen sus datos. La API de datos abiertos de la SMV respondió con tiempos de espera agotados, por lo que se optó por el portal de la BVL, que publica los mismos estados. Salida: <code>salidas/diagnostico_fuentes.txt</code>." },
    { paso: "Paso 1", titulo: "Extracción por API", archivo: "01_extraccion_api.py",
      texto: "Consulta la API de BCRPData (EMBIG Perú, PN01129XM, e Índice General BVL, PN01142MM) y descarga de Yahoo Finance, con <code>yfinance</code>, los precios mensuales de las 20 acciones y el rendimiento del bono del Tesoro a 10 años (<code>^TNX</code>). Tiempo aproximado: 1 minuto." },
    { paso: "Paso 2", titulo: "Raspado web de la BVL", archivo: "02_scraping_web.py",
      texto: "Reproduce las solicitudes internas del portal de la BVL: busca el código de cada emisor y descarga, página por página, sus estados financieros trimestrales individuales. Consulta <code>robots.txt</code>, espera 1,5 s entre solicitudes y se identifica con un User-Agent académico. La ejecución tomó 46,7 minutos y descargó 119 664 filas de cuentas." },
    { paso: "Paso 3", titulo: "Limpieza de datos", archivo: "03_limpieza_datos.py",
      texto: "Lee los datos crudos como texto, verifica su hash, comprueba dos identidades contables, lleva las series de mercado a frecuencia trimestral y marca los valores extremos sin eliminarlos. Genera el CSV oficial (1 039 × 29) y su copia en Excel." },
    { paso: "Paso 4", titulo: "Análisis", archivo: "04_analisis.py",
      texto: "Calcula el WACC con y sin escudo, estima el panel con efectos fijos, la prueba de Hausman y el diagnóstico del modelo, y genera las 6 tablas, las 4 figuras y <code>resumen_resultados.txt</code>." },
  ];

  // ---------------------------------------------------------------- Scripts en pestañas
  function montarScripts() {
    const pestanas = document.getElementById("pestanas-scripts");
    const panel = document.getElementById("panel-script");
    const cache = {};
    pestanas.innerHTML = SCRIPTS.map((s, i) =>
      '<button type="button" class="pestana" role="tab" id="tab-' + i + '" aria-controls="panel-script" aria-selected="' + (i === 0) + '" tabindex="' + (i === 0 ? 0 : -1) + '">' +
      s.paso + '<span class="hidden sm:inline">: ' + s.titulo + "</span></button>").join("");
    const botones = [...pestanas.querySelectorAll(".pestana")];

    async function mostrar(i, enfocar) {
      botones.forEach((b, k) => { b.setAttribute("aria-selected", k === i); b.tabIndex = k === i ? 0 : -1; });
      if (enfocar) botones[i].focus();
      panel.setAttribute("aria-labelledby", "tab-" + i);
      const s = SCRIPTS[i];
      const ruta = RAIZ + "/codigo/" + s.archivo;
      const url = S.rutaURL(ruta);
      panel.innerHTML = '<div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]">' +
        '<div><h3 class="text-2xl">' + s.titulo + '</h3><p class="mt-2"><code>codigo/' + s.archivo + '</code></p><p class="texto-sec mt-4">' + s.texto + "</p>" +
        '<div class="mt-6 flex flex-wrap gap-2"><button type="button" class="btn btn-secundario btn-chico" data-copiar>' + S.icono("copiar") + "Copiar</button>" +
        '<a class="btn btn-primario btn-chico" href="' + url + '" download>' + S.icono("descargar") + "Descargar .py</a></div></div>" +
        '<div><div class="bloque-codigo-envoltura"><pre class="language-python"><code class="language-python">Cargando…</code></pre></div>' +
        '<button type="button" class="btn btn-secundario btn-chico mt-3" data-expandir aria-expanded="false">Ver el script completo</button></div></div>';
      try {
        const texto = cache[ruta] || (cache[ruta] = await fetch(url).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); }));
        const code = panel.querySelector("pre code");
        code.textContent = texto;
        if (window.Prism && window.Prism.languages.python) window.Prism.highlightElement(code);
        const lineas = texto.replace(/\s+$/, "").split("\n").length;
        panel.querySelector("[data-copiar]").addEventListener("click", (e) => S.copiar(texto, e.currentTarget));
        const exp = panel.querySelector("[data-expandir]");
        exp.textContent = "Ver el script completo (" + lineas + " líneas)";
        exp.addEventListener("click", () => {
          const env = panel.querySelector(".bloque-codigo-envoltura");
          const abierto = env.classList.toggle("expandido");
          exp.setAttribute("aria-expanded", abierto);
          exp.textContent = abierto ? "Contraer" : "Ver el script completo (" + lineas + " líneas)";
        });
      } catch (err) {
        S.avisoError(panel.querySelector(".bloque-codigo-envoltura"), err.message);
      }
    }
    botones.forEach((b, i) => b.addEventListener("click", () => mostrar(i)));
    pestanas.addEventListener("keydown", (e) => {
      const i = botones.findIndex((b) => b.getAttribute("aria-selected") === "true");
      if (e.key === "ArrowRight") { e.preventDefault(); mostrar((i + 1) % botones.length, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); mostrar((i - 1 + botones.length) % botones.length, true); }
      if (e.key === "Home") { e.preventDefault(); mostrar(0, true); }
      if (e.key === "End") { e.preventDefault(); mostrar(botones.length - 1, true); }
    });
    const desdeURL = /paso-(\d)/.exec(location.hash);
    mostrar(desdeURL ? Math.min(4, +desdeURL[1]) : 0);
  }

  // ---------------------------------------------------------------- Tablas de salidas
  const formatoCelda = (v) => (/^-?\d+\.\d+$/.test(v) ? S.num(parseFloat(v), 2) : S.escapar(v).replace(/^-(?=\d)/, "−"));

  async function montarTablas() {
    const cont = document.getElementById("lista-tablas");
    try {
      const tablas = await S.cargarJSON("assets/data/tablas.json");
      cont.innerHTML = Object.entries(tablas).map(([nombre, t], k) => {
        const cab = "<tr>" + t.columnas.map((c) => '<th scope="col">' + S.escapar(c) + "</th>").join("") + "</tr>";
        const filas = t.filas.map((f) => {
          const esEE = /\(e\. e\.\)$/.test(f[0]);
          const etiqueta = esEE ? '<span class="sr-only">' + S.escapar(f[0]) + "</span>" : S.escapar(f[0]);
          return "<tr>" + '<th scope="row" style="font-weight:' + (esEE ? 400 : 700) + '">' + etiqueta + "</th>" +
            f.slice(1).map((v) => "<td" + (esEE ? ' class="ee"' : "") + ">" + formatoCelda(v) + "</td>").join("") + "</tr>";
        }).join("");
        const csv = S.rutaURL(RAIZ + "/salidas/" + nombre + ".csv"), tex = S.rutaURL(RAIZ + "/salidas/" + nombre + ".tex");
        return '<div data-revelar="arriba"><div class="tabla-envoltura"><table class="tabla"><caption>Tabla ' + (k + 1) + ". " + S.escapar(t.titulo) +
          "</caption><thead>" + cab + "</thead><tbody>" + filas + "</tbody></table>" +
          '<p class="tabla-nota"><em>Nota.</em> ' + S.escapar(t.nota) + "</p></div>" +
          '<div class="mt-3 flex flex-wrap gap-2"><a class="btn btn-secundario btn-chico" href="' + csv + '" download>' + S.icono("descargar") + nombre + ".csv</a>" +
          '<a class="btn btn-secundario btn-chico" href="' + tex + '" download>' + S.icono("descargar") + nombre + ".tex</a></div></div>";
      }).join("");
      if (window.gsap && window.ScrollTrigger && !S.reducirMovimiento()) {
        cont.querySelectorAll("[data-revelar]").forEach((el) => window.gsap.fromTo(el, { opacity: 0, y: 24 }, {
          opacity: 1, y: 0, duration: 0.6, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
      } else {
        cont.querySelectorAll("[data-revelar]").forEach((el) => { el.style.opacity = 1; });
      }
    } catch (err) { S.avisoError(cont, err.message); }
  }

  // ---------------------------------------------------------------- Hashes
  async function montarHashes() {
    const cont = document.getElementById("tabla-hashes");
    try {
      const hashes = await S.cargarJSON("assets/data/hashes.json");
      cont.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><caption>Verificación de integridad (SHA-256)</caption>' +
        '<thead><tr><th scope="col">Archivo</th><th scope="col" style="text-align:left">Hash SHA-256</th><th scope="col"><span class="sr-only">Copiar</span></th></tr></thead><tbody>' +
        hashes.map((h) => '<tr><th scope="row" style="font-weight:700;overflow-wrap:anywhere"><code style="font-size:.82rem">' + S.escapar(h.archivo) + "</code></th>" +
          '<td class="hash">' + h.hash + '</td><td><button type="button" class="btn btn-secundario btn-chico" data-hash="' + h.hash + '" aria-label="Copiar el hash de ' +
          S.escapar(h.archivo) + '">' + S.icono("copiar") + "Copiar</button></td></tr>").join("") + "</tbody></table></div>";
      cont.addEventListener("click", (e) => { const b = e.target.closest("[data-hash]"); if (b) S.copiar(b.dataset.hash, b); });
    } catch (err) { S.avisoError(cont, err.message); }
  }

  // ---------------------------------------------------------------- Descargas (desde manifest.json)
  async function montarDescargas() {
    const cont = document.getElementById("lista-descargas");
    try {
      const m = await window.Explorador.cargarManifest();
      const grupo = (ruta, titulo, desc) => {
        const nodo = window.Explorador.buscar(m.arbol, ruta);
        const archivos = [];
        (function recorrer(n) { n.hijos.forEach((h) => (h.carpeta ? recorrer(h) : h.nombre !== ".gitkeep" && archivos.push(h))); })(nodo);
        return '<div class="tarjeta" style="overflow:hidden"><div style="padding:18px 20px;border-bottom:2px solid var(--border)"><h3 class="text-xl">' + titulo +
          '</h3><p class="texto-sec mt-1" style="font-size:.95rem">' + desc + '</p></div><ul class="lista-archivos" style="max-height:none">' +
          archivos.map((a) => '<li><a class="btn-fila" href="' + S.rutaURL(a.ruta) + '" download style="display:flex;align-items:center;gap:12px;min-height:48px;padding:8px 12px;border-radius:12px;color:var(--text);text-decoration:none">' +
            S.icono("descargar", "ico") + '<span class="nombre">' + S.escapar(a.ruta.slice(ruta.length + 1)) + '</span><span class="peso">' + S.peso(a.bytes) + "</span></a></li>").join("") +
          "</ul></div>";
      };
      cont.innerHTML = grupo(RAIZ + "/datos_crudos", "Datos crudos", "Respuestas de las APIs y del raspado, sin editar, y las respuestas originales de la BVL comprimidas.") +
        grupo(RAIZ + "/datos_procesados", "Datos procesados", "La base final de 1 039 emisora-trimestres y 29 columnas (CSV oficial y copia en Excel).");
    } catch (err) { S.avisoError(cont, err.message); }
  }

  // ---------------------------------------------------------------- README
  async function montarReadme() {
    const cont = document.getElementById("contenido-readme");
    try {
      const r = await fetch(S.rutaURL(RAIZ + "/README.md"));
      if (!r.ok) throw new Error("HTTP " + r.status);
      const texto = (await r.text()).replace(/^﻿/, "");
      cont.innerHTML = window.marked ? window.marked.parse(texto) : "<pre>" + S.escapar(texto) + "</pre>";
      cont.querySelectorAll("a[href^='http']").forEach((a) => { a.target = "_blank"; a.rel = "noopener"; });
      cont.querySelectorAll("pre code").forEach((c) => { if (window.Prism) window.Prism.highlightElement(c); });
    } catch (err) { S.avisoError(cont, err.message); }
  }

  document.addEventListener("DOMContentLoaded", () => {
    montarScripts();
    montarTablas();
    montarHashes();
    montarDescargas();
    montarReadme();
    window.Explorador.montar(document.getElementById("explorador"), {
      raiz: RAIZ, nombreRaiz: "3_BASE_DATOS_CODIGO", inicial: RAIZ + "/diccionario_variables.md",
    });
  });
})();
