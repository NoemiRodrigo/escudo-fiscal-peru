/* =============================================================================
   explorador.js — Explorador de carpetas de entrega/ (lee manifest.json).
   Ruta de navegación, lista de archivos y visor: .tex/.py/.md/.txt/.json/.csv con
   resaltado de sintaxis (Prism), imágenes, PDF y descarga de cualquier archivo.
   El archivo abierto queda en la URL (#archivo=...) para poder enlazarlo.
   ============================================================================= */
(function () {
  "use strict";
  const S = window.Sitio;
  let manifestPromesa = null;
  const cargarManifest = () => (manifestPromesa = manifestPromesa || S.cargarJSON("manifest.json"));

  const LIMITE_TEXTO = 450 * 1024;          // por encima, solo descarga
  const LENGUAJE = { latex: "latex", python: "python", markdown: "markdown", json: "json", csv: "csv", html: "markup", texto: "none" };
  const ICONO_TIPO = { latex: "codigo", python: "codigo", markdown: "documento", texto: "documento", json: "datos", csv: "tabla",
    pdf: "documento", imagen: "imagen", excel: "tabla", comprimido: "datos", html: "enlace", otro: "documento" };

  function buscar(nodo, ruta) {
    if (nodo.ruta === ruta) return nodo;
    if (!nodo.hijos) return null;
    for (const h of nodo.hijos) {
      if (ruta === h.ruta || ruta.startsWith(h.ruta + "/")) return buscar(h, ruta);
    }
    return null;
  }

  function parsearCSV(texto, maxFilas) {
    const filas = [];
    let fila = [], campo = "", comillas = false;
    for (let i = 0; i < texto.length; i++) {
      const c = texto[i];
      if (comillas) {
        if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
        else if (c === '"') comillas = false;
        else campo += c;
      } else if (c === '"') comillas = true;
      else if (c === ",") { fila.push(campo); campo = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && texto[i + 1] === "\n") i++;
        fila.push(campo); filas.push(fila); fila = []; campo = "";
        if (filas.length > maxFilas) break;
      } else campo += c;
    }
    if (campo || fila.length) { fila.push(campo); filas.push(fila); }
    return filas.filter((f) => f.length > 1 || f[0] !== "");
  }

  function montar(contenedor, opciones) {
    const raiz = opciones.raiz;
    const id = contenedor.id || "explorador";
    contenedor.innerHTML =
      '<div class="explorador">' +
      '<div class="tarjeta" style="overflow:hidden">' +
      '<nav class="ruta" aria-label="Ruta de carpetas"></nav>' +
      '<div style="border-top:2px solid var(--border)"><ul class="lista-archivos" aria-label="Contenido de la carpeta"></ul></div></div>' +
      '<section class="tarjeta visor-archivo" aria-live="polite" aria-label="Vista del archivo">' +
      '<div class="visor-vacio">' + S.icono("documento") + "<p>Elige un archivo de la lista para verlo aquí.</p></div></section></div>";
    const nav = contenedor.querySelector(".ruta");
    const lista = contenedor.querySelector(".lista-archivos");
    const visor = contenedor.querySelector(".visor-archivo");
    let arbol = null, carpeta = null, abierto = null;

    function pintarRuta() {
      const partes = carpeta.ruta.split("/");
      const base = raiz.split("/").length;
      const migas = [];
      for (let i = base - 1; i < partes.length; i++) {
        const ruta = partes.slice(0, i + 1).join("/");
        const nombre = i === base - 1 ? (opciones.nombreRaiz || partes[i]) : partes[i];
        migas.push({ ruta, nombre });
      }
      nav.innerHTML = migas.map((m, i) => {
        const actual = i === migas.length - 1;
        return (i ? '<span class="sep" aria-hidden="true">/</span>' : S.icono("carpeta", "ico") ) +
          '<button type="button" data-ruta="' + S.escapar(m.ruta) + '"' + (actual ? ' aria-current="location"' : "") + ">" + S.escapar(m.nombre) + "</button>";
      }).join("");
      const ico = nav.querySelector("svg.ico");
      if (ico) { ico.style.width = "20px"; ico.style.height = "20px"; ico.style.color = "var(--accent-text)"; }
    }

    function pintarLista() {
      const filas = [];
      if (carpeta.ruta !== raiz) {
        const padre = carpeta.ruta.split("/").slice(0, -1).join("/");
        filas.push('<li><button type="button" data-carpeta="' + S.escapar(padre) + '">' + S.icono("arriba", "ico") +
          '<span class="nombre">Subir un nivel</span></button></li>');
      }
      carpeta.hijos.forEach((h) => {
        if (h.carpeta) {
          const n = h.hijos.length;
          filas.push('<li><button type="button" data-carpeta="' + S.escapar(h.ruta) + '">' + S.icono("carpeta", "ico carpeta") +
            '<span class="nombre">' + S.escapar(h.nombre) + '</span><span class="peso">' + n + (n === 1 ? " elemento" : " elementos") + "</span></button></li>");
        } else {
          filas.push('<li><button type="button" data-archivo="' + S.escapar(h.ruta) + '"' + (abierto === h.ruta ? ' aria-current="true"' : "") + ">" +
            S.icono(ICONO_TIPO[h.tipo] || "documento", "ico") + '<span class="nombre">' + S.escapar(h.nombre) +
            '</span><span class="peso">' + S.peso(h.bytes) + "</span></button></li>");
        }
      });
      lista.innerHTML = filas.join("");
    }

    function irA(ruta, enfocar) {
      const n = buscar(arbol, ruta);
      if (!n || !n.carpeta) return;
      carpeta = n;
      pintarRuta();
      pintarLista();
      if (enfocar) { const b = lista.querySelector("button"); if (b) b.focus(); }
    }

    function cabecera(n, extra) {
      const url = S.rutaURL(n.ruta);
      return '<div class="visor-archivo-cabeza"><h3>' + S.escapar(n.nombre) + ' <span class="chip" style="margin-left:6px">' + S.peso(n.bytes) + "</span></h3>" +
        '<div class="flex flex-wrap gap-2">' + (extra || "") +
        '<a class="btn btn-secundario btn-chico" href="' + url + '" target="_blank" rel="noopener">' + S.icono("externo") + "Abrir</a>" +
        '<a class="btn btn-primario btn-chico" href="' + url + '" download="' + S.escapar(n.nombre) + '">' + S.icono("descargar") + "Descargar</a></div></div>";
    }

    async function abrir(ruta, desplazar) {
      const n = buscar(arbol, ruta);
      if (!n || n.carpeta) return;
      abierto = ruta;
      const dir = ruta.split("/").slice(0, -1).join("/");
      if (carpeta.ruta !== dir) irA(dir); else pintarLista();
      try { history.replaceState(null, "", "#archivo=" + encodeURIComponent(ruta)); } catch (e) { /* sin historial */ }
      const url = S.rutaURL(n.ruta);
      const esTexto = LENGUAJE[n.tipo] !== undefined;

      if (n.tipo === "imagen") {
        visor.innerHTML = cabecera(n) + '<div class="visor-archivo-cuerpo" style="padding:16px;background:#fff"><img src="' + url + '" alt="' + S.escapar(n.nombre) + '" loading="lazy"></div>';
      } else if (n.tipo === "pdf") {
        const movil = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
        visor.innerHTML = cabecera(n) + '<div class="visor-archivo-cuerpo">' + (movil
          ? '<div class="visor-vacio">' + S.icono("documento") + '<p>En el celular, el PDF se abre en una pestaña nueva.</p><a class="btn btn-primario" href="' + url + '" target="_blank" rel="noopener">' + S.icono("externo") + "Abrir PDF</a></div>"
          : '<iframe src="' + url + '#view=FitH" title="' + S.escapar(n.nombre) + '" loading="lazy"></iframe>') + "</div>";
      } else if (esTexto && n.bytes <= LIMITE_TEXTO) {
        visor.innerHTML = cabecera(n, '<button type="button" class="btn btn-secundario btn-chico" data-copiar>' + S.icono("copiar") + "Copiar</button>") +
          '<div class="visor-archivo-cuerpo"><div class="visor-vacio"><p>Cargando…</p></div></div>';
        try {
          const r = await fetch(url);
          if (!r.ok) throw new Error("HTTP " + r.status);
          let texto = await r.text();
          if (abierto !== ruta) return;
          texto = texto.replace(/^﻿/, "");
          const cuerpo = visor.querySelector(".visor-archivo-cuerpo");
          visor.querySelector("[data-copiar]").addEventListener("click", (e) => S.copiar(texto, e.currentTarget));
          if (n.tipo === "markdown" && window.marked) {
            cuerpo.innerHTML = '<div class="markdown" style="padding:20px 24px">' + window.marked.parse(texto) + "</div>";
            cuerpo.querySelectorAll("pre code").forEach((c) => { if (window.Prism) window.Prism.highlightElement(c); });
          } else if (n.tipo === "csv") {
            const filas = parsearCSV(texto, 200);
            cuerpo.innerHTML = '<p class="grafico-nota" style="padding:10px 16px 0">Vista previa de las primeras ' + Math.min(200, filas.length - 1) +
              " filas. Descarga el archivo para verlo completo.</p>" + '<div style="padding:10px 16px 16px"><div class="tabla-envoltura"><table class="tabla"><thead><tr>' +
              filas[0].map((c) => '<th scope="col">' + S.escapar(c) + "</th>").join("") + "</tr></thead><tbody>" +
              filas.slice(1, 201).map((f) => "<tr>" + f.map((c) => "<td>" + S.escapar(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div></div>";
          } else {
            if (n.tipo === "json") { try { texto = JSON.stringify(JSON.parse(texto), null, 2); } catch (e) { /* se muestra tal cual */ } }
            const lang = LENGUAJE[n.tipo];
            cuerpo.innerHTML = '<pre class="language-' + lang + '" style="border-radius:0;max-height:none"><code class="language-' + lang + '"></code></pre>';
            const code = cuerpo.querySelector("code");
            code.textContent = texto;
            if (window.Prism && lang !== "none" && window.Prism.languages[lang]) window.Prism.highlightElement(code);
          }
        } catch (err) {
          S.avisoError(visor.querySelector(".visor-archivo-cuerpo"), err.message);
        }
      } else {
        const motivo = esTexto ? "El archivo pesa " + S.peso(n.bytes) + " y es demasiado grande para mostrarlo aquí."
          : "Este tipo de archivo no se puede previsualizar en el navegador.";
        visor.innerHTML = cabecera(n) + '<div class="visor-archivo-cuerpo"><div class="visor-vacio">' + S.icono("descargar") +
          "<p>" + motivo + "<br>Descárgalo para abrirlo en tu computadora.</p></div></div>";
      }
      if (desplazar && window.matchMedia("(max-width: 1023px)").matches) visor.scrollIntoView({ behavior: S.reducirMovimiento() ? "auto" : "smooth", block: "start" });
    }

    nav.addEventListener("click", (e) => { const b = e.target.closest("button[data-ruta]"); if (b) irA(b.dataset.ruta, true); });
    lista.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.carpeta !== undefined) irA(b.dataset.carpeta, true);
      else if (b.dataset.archivo) abrir(b.dataset.archivo, true);
    });

    cargarManifest().then((m) => {
      arbol = m.arbol;
      const nodoRaiz = buscar(arbol, raiz);
      if (!nodoRaiz) throw new Error("No se encontró la carpeta " + raiz + " en manifest.json");
      carpeta = nodoRaiz;
      irA(raiz);
      const enlace = decodeURIComponent((location.hash.match(/archivo=([^&]+)/) || [])[1] || "");
      if (enlace.startsWith(raiz + "/")) abrir(enlace, false);
      else if (opciones.inicial) abrir(opciones.inicial, false);
    }).catch((err) => S.avisoError(lista, err.message));

    return {
      abrirCarpeta: (ruta) => { if (arbol) irA(ruta, true); },
      abrirArchivo: (ruta) => { if (arbol) abrir(ruta, true); },
    };
  }

  window.Explorador = { montar, cargarManifest, buscar };
})();
