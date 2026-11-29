/* =============================================================================
   comun.js — Barra superior, pie, tema claro/oscuro, menú móvil, animaciones
   de entrada (GSAP + ScrollTrigger), contadores, parallax y visor de imágenes.
   ============================================================================= */
(function () {
  "use strict";

  const ENLACES = {
    dashboard: "https://noemirodrigo.github.io/dashboard-escudo-fiscal/",
    repositorio: "https://github.com/NoemiRodrigo/Finanzas1-u2-escudo-fiscal",
    web: "https://noemirodrigo.github.io/escudo-fiscal-peru/",
    articulo: "entrega/1_PRODUCTOS_NOEMI_JULIA_RODRIGO_QUINTO/01_Articulo/Articulo_RODRIGO_QUINTO_NOEMI.pdf",
  };

  // Iconos de trazo (estilo uniforme: 24 × 24, trazo 2)
  const ICONOS = {
    flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    arriba: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    externo: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    descargar: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    documento: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    carpeta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    grafico: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    codigo: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    datos: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    panel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    luna: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    cerrar: '<path d="M6 6l12 12M18 6L6 18"/>',
    ojo: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    imagen: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5L5 20"/>',
    diapositiva: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    enlace: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    tabla: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
    escudo: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/>',
  };
  function icono(nombre, clase) {
    return '<svg class="' + (clase || "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONOS[nombre] || "") + "</svg>";
  }

  // Formato numérico peruano: coma decimal y espacio de miles
  function num(valor, decimales) {
    if (valor === null || valor === undefined || isNaN(valor)) return "—";
    const d = decimales === undefined ? 2 : decimales;
    const s = Math.abs(valor).toFixed(d).split(".");
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return (valor < 0 ? "−" : "") + s.join(",");
  }

  const reducirMovimiento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------- Tema
  function temaActual() { return document.documentElement.getAttribute("data-theme") || "dark"; }
  function ponerTema(tema) {
    document.documentElement.setAttribute("data-theme", tema);
    try { localStorage.setItem("tema", tema); } catch (e) { /* almacenamiento bloqueado */ }
    document.querySelectorAll(".tema-btn").forEach((b) => {
      b.setAttribute("aria-pressed", tema === "light" ? "true" : "false");
      b.setAttribute("aria-label", tema === "light" ? "Cambiar a modo oscuro" : "Cambiar a modo claro");
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", tema === "light" ? "#FFFFFF" : "#131F24");
    document.dispatchEvent(new CustomEvent("cambio-tema", { detail: tema }));
  }

  // ---------------------------------------------------------------- Cabecera y pie
  const PAGINAS = [
    { id: "inicio", href: "index.html", texto: "Inicio" },
    { id: "productos", href: "productos.html", texto: "Productos" },
    { id: "desarrollo", href: "desarrollo.html", texto: "Desarrollo" },
    { id: "codigo", href: "codigo.html", texto: "Datos y código" },
  ];

  function marcaSVG() {
    // Escudo con barras: identidad propia del sitio
    return '<svg class="marca-icono" viewBox="0 0 40 40" aria-hidden="true">' +
      '<rect width="40" height="40" rx="12" fill="var(--green)"/>' +
      '<path d="M20 7l10 3.8v7.4c0 6.1-4.2 11.3-10 12.8-5.8-1.5-10-6.7-10-12.8v-7.4z" fill="var(--on-green)" opacity=".9"/>' +
      '<rect x="14.5" y="19" width="3" height="6" rx="1" fill="var(--green)"/>' +
      '<rect x="18.5" y="15.5" width="3" height="9.5" rx="1" fill="var(--green)"/>' +
      '<rect x="22.5" y="12.5" width="3" height="12.5" rx="1" fill="var(--green)"/></svg>';
  }

  function pintarCabecera() {
    const lugar = document.getElementById("cabecera");
    if (!lugar) return;
    const actual = document.body.dataset.pagina;
    const enlaces = PAGINAS.map((p) =>
      '<a href="' + p.href + '"' + (p.id === actual ? ' aria-current="page"' : "") + ">" + p.texto + "</a>").join("");
    lugar.innerHTML =
      '<header class="cabecera" id="barra"><div class="contenedor">' +
      '<a class="marca" href="index.html" aria-label="Escudo fiscal · Perú, ir al inicio">' + marcaSVG() +
      '<span class="marca-texto">Escudo fiscal · Perú<small>Finanzas I · UNCP</small></span></a>' +
      '<nav class="nav" aria-label="Principal">' + enlaces + "</nav>" +
      '<div class="acciones-cabecera">' +
      '<a class="btn btn-primario btn-chico btn-dashboard" href="' + ENLACES.dashboard + '" target="_blank" rel="noopener">' +
      icono("panel") + "Dashboard</a>" +
      '<button type="button" class="btn btn-secundario btn-icono tema-btn" aria-pressed="false" aria-label="Cambiar a modo claro">' +
      icono("luna", "luna") + icono("sol", "sol") + "</button>" +
      '<button type="button" class="btn btn-secundario btn-icono solo-movil" id="btn-menu" aria-expanded="false" aria-controls="menu-movil" aria-label="Abrir menú">' +
      icono("menu") + "</button></div></div></header>" +
      '<nav class="menu-movil" id="menu-movil" aria-label="Principal (móvil)">' +
      PAGINAS.map((p) => '<a href="' + p.href + '"' + (p.id === actual ? ' aria-current="page"' : "") + ">" + p.texto + icono("flecha", "w-5 h-5") + "</a>").join("") +
      '<a href="' + ENLACES.dashboard + '" target="_blank" rel="noopener">Dashboard interactivo' + icono("externo", "w-5 h-5") + "</a></nav>";

    lugar.querySelectorAll(".tema-btn").forEach((b) =>
      b.addEventListener("click", () => ponerTema(temaActual() === "light" ? "dark" : "light")));
    ponerTema(temaActual());

    const btnMenu = document.getElementById("btn-menu");
    const menu = document.getElementById("menu-movil");
    function cerrarMenu() {
      menu.classList.remove("abierto");
      btnMenu.setAttribute("aria-expanded", "false");
      btnMenu.setAttribute("aria-label", "Abrir menú");
      btnMenu.innerHTML = icono("menu");
    }
    btnMenu.addEventListener("click", () => {
      const abrir = !menu.classList.contains("abierto");
      if (!abrir) return cerrarMenu();
      menu.classList.add("abierto");
      btnMenu.setAttribute("aria-expanded", "true");
      btnMenu.setAttribute("aria-label", "Cerrar menú");
      btnMenu.innerHTML = icono("cerrar");
      const primero = menu.querySelector("a");
      if (primero) primero.focus();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrarMenu(); btnMenu.focus(); }
    });
    menu.addEventListener("click", (e) => { if (e.target.closest("a")) cerrarMenu(); });

    const barra = document.getElementById("barra");
    const alDesplazar = () => barra.classList.toggle("con-borde", window.scrollY > 8);
    window.addEventListener("scroll", alDesplazar, { passive: true });
    alDesplazar();
  }

  function pintarPie() {
    const lugar = document.getElementById("pie");
    if (!lugar) return;
    lugar.innerHTML =
      '<footer class="pie-pagina"><div class="contenedor">' +
      '<div class="grid gap-10 lg:grid-cols-[1.3fr_1fr_1fr]">' +
      "<div>" +
      '<div class="logos"><img src="assets/img/logos/logo_uncp.webp" width="388" height="360" alt="Logo de la Universidad Nacional del Centro del Perú" loading="lazy" decoding="async">' +
      '<img src="assets/img/logos/logo_facultad.webp" width="394" height="323" alt="Logo de la Facultad de Economía de la UNCP" loading="lazy" decoding="async"></div>' +
      '<p class="dato mt-5"><strong>El escudo fiscal y su efecto sobre el costo de capital de las empresas peruanas</strong></p>' +
      '<p class="dato mt-2">Artículo de aplicación · Finanzas I (055D) · Unidad II · S10: El costo del capital</p></div>' +
      "<div><h2>Autoría</h2>" +
      '<p class="dato mt-3"><strong>Estudiante:</strong> Noemi Julia Rodrigo Quinto<br>Código de matrícula: 2024200521A</p>' +
      '<p class="dato mt-3"><strong>Docente:</strong> Dr. Ciro Iván Machacuay Meza</p>' +
      '<p class="dato mt-3">Escuela Profesional de Economía · Facultad de Economía<br>Universidad Nacional del Centro del Perú · Huancayo</p></div>' +
      "<div><h2>Enlaces</h2>" +
      '<div class="enlaces-pie mt-3">' +
      '<a href="' + ENLACES.dashboard + '" target="_blank" rel="noopener">' + icono("panel") + "Dashboard interactivo</a>" +
      '<a href="' + ENLACES.repositorio + '" target="_blank" rel="noopener">' + icono("codigo") + "Repositorio de datos y código</a>" +
      '<a href="' + ENLACES.web + '">' + icono("enlace") + "Esta página web</a>" +
      '<a href="' + ENLACES.articulo + '" target="_blank" rel="noopener">' + icono("documento") + "Artículo (PDF)</a></div></div></div>" +
      '<p class="creditos">Datos: Bolsa de Valores de Lima (estados financieros), Yahoo Finance (precios y ^TNX) y BCRPData (EMBIG Perú e Índice General BVL). ' +
      "Periodo 2013-T1 a 2025-T4 · fecha de extracción: 20 de noviembre de 2026. " +
      "Ilustraciones SVG propias; las imágenes son portadas, figuras y pósteres del propio trabajo. Sin fotografías de terceros.</p>" +
      "</div></footer>";
  }

  // ---------------------------------------------------------------- Visor de imágenes (dialog)
  function prepararVisor() {
    let dialogo = document.getElementById("visor");
    if (!dialogo) {
      dialogo = document.createElement("dialog");
      dialogo.id = "visor";
      dialogo.className = "visor";
      dialogo.setAttribute("aria-labelledby", "visor-titulo");
      dialogo.innerHTML = '<div class="visor-barra"><h2 id="visor-titulo"></h2>' +
        '<a class="btn btn-secundario btn-chico" id="visor-abrir" target="_blank" rel="noopener">' + icono("externo") + "Abrir</a>" +
        '<button type="button" class="btn btn-secundario btn-icono" id="visor-cerrar" aria-label="Cerrar">' + icono("cerrar") + "</button></div>" +
        '<div class="visor-cuerpo"><img id="visor-img" alt=""></div>';
      document.body.appendChild(dialogo);
      dialogo.querySelector("#visor-cerrar").addEventListener("click", () => dialogo.close());
      dialogo.addEventListener("click", (e) => { if (e.target === dialogo) dialogo.close(); });
    }
    document.addEventListener("click", (e) => {
      const disparador = e.target.closest("[data-ampliar]");
      if (!disparador) return;
      e.preventDefault();
      const img = dialogo.querySelector("#visor-img");
      img.src = disparador.dataset.ampliar;
      img.alt = disparador.dataset.alt || "";
      dialogo.querySelector("#visor-titulo").textContent = disparador.dataset.titulo || "";
      dialogo.querySelector("#visor-abrir").href = disparador.dataset.original || disparador.dataset.ampliar;
      dialogo.showModal();
    });
  }

  // ---------------------------------------------------------------- Animaciones
  function animarContador(el) {
    const meta = parseFloat(el.dataset.contar);
    const dec = parseInt(el.dataset.decimales || "0", 10);
    const destino = el.querySelector(".valor") || el;
    if (reducirMovimiento() || !window.gsap) { destino.textContent = num(meta, dec); return; }
    const estado = { v: 0 };
    window.gsap.to(estado, {
      v: meta, duration: 1.6, ease: "power2.out",
      onUpdate: () => { destino.textContent = num(estado.v, dec); },
    });
  }

  function prepararAnimaciones() {
    const gsap = window.gsap;
    const contadores = document.querySelectorAll("[data-contar]");
    if (!gsap || !window.ScrollTrigger) {
      document.documentElement.classList.remove("js-anim");
      contadores.forEach(animarContador);
      return;
    }
    gsap.registerPlugin(window.ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      // Título del héroe: fundido de entrada
      gsap.utils.toArray("[data-revelar='heroe']").forEach((el, i) => {
        gsap.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, delay: 0.1 + i * 0.12, ease: "power3.out" });
      });
      // Bloques que entran al hacer scroll (desde abajo o desde los costados)
      const desplazamientos = { arriba: { y: 28 }, izquierda: { x: -56 }, derecha: { x: 56 }, fade: {} };
      gsap.utils.toArray("[data-revelar]:not([data-revelar='heroe'])").forEach((el) => {
        const desde = desplazamientos[el.dataset.revelar] || desplazamientos.arriba;
        gsap.fromTo(el, Object.assign({ opacity: 0 }, desde), {
          opacity: 1, x: 0, y: 0, duration: 0.8, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 86%", once: true },
        });
      });
      // Grupos con escalonado
      gsap.utils.toArray("[data-escalonar]").forEach((grupo) => {
        const hijos = grupo.children;
        gsap.fromTo(hijos, { opacity: 0, y: 22 }, {
          opacity: 1, y: 0, duration: 0.55, ease: "power2.out", stagger: 0.06,
          scrollTrigger: { trigger: grupo, start: "top 85%", once: true },
        });
      });
    });
    // Parallax suave de las figuras (solo en pantallas anchas: en el celular se omite)
    mm.add("(prefers-reduced-motion: no-preference) and (min-width: 1024px)", () => {
      gsap.utils.toArray("[data-parallax]").forEach((el) => {
        const f = parseFloat(el.dataset.parallax || "0.06");
        gsap.fromTo(el, { yPercent: f * 100 }, {
          yPercent: -f * 100, ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    });
    mm.add("(prefers-reduced-motion: reduce)", () => {
      document.documentElement.classList.remove("js-anim");
    });

    contadores.forEach((el) => {
      window.ScrollTrigger.create({ trigger: el, start: "top 92%", once: true, onEnter: () => animarContador(el) });
    });
  }

  // ---------------------------------------------------------------- Utilidades compartidas
  async function cargarJSON(ruta) {
    const r = await fetch(ruta, { cache: "no-cache" });
    if (!r.ok) throw new Error("No se pudo cargar " + ruta + " (HTTP " + r.status + ")");
    return r.json();
  }
  function avisoError(contenedor, mensaje) {
    if (!contenedor) return;
    contenedor.innerHTML = '<div class="visor-vacio" role="alert">' + icono("documento") +
      "<p><strong>No se pudo cargar este contenido.</strong><br>" + mensaje +
      (location.protocol === "file:" ? "<br>Abre el sitio con un servidor local (por ejemplo, <code>python -m http.server</code>) o desde GitHub Pages." : "") +
      "</p></div>";
  }
  function peso(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1048576) return num(bytes / 1024, 1) + " KB";
    return num(bytes / 1048576, 1) + " MB";
  }
  function escapar(t) {
    return String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  async function copiar(texto, boton) {
    try {
      await navigator.clipboard.writeText(texto);
      if (boton) {
        const antes = boton.innerHTML;
        boton.innerHTML = icono("check") + "Copiado";
        setTimeout(() => { boton.innerHTML = antes; }, 1600);
      }
    } catch (e) { /* sin permiso de portapapeles */ }
  }
  function rutaURL(ruta) {
    return ruta.split("/").map(encodeURIComponent).join("/");
  }

  window.Sitio = { ENLACES, icono, num, reducirMovimiento, cargarJSON, avisoError, peso, escapar, copiar, rutaURL };

  document.addEventListener("DOMContentLoaded", () => {
    pintarCabecera();
    pintarPie();
    prepararVisor();
    // Pinta iconos declarados en el HTML: <span data-icono="flecha"></span>
    document.querySelectorAll("[data-icono]").forEach((el) => { el.outerHTML = icono(el.dataset.icono, el.className); });
    prepararAnimaciones();
  });
})();
