/* =============================================================================
   graficos.js — Gráficos animados con D3 (datos en assets/data/*.json,
   generados por scripts/generar_datos.py con los criterios de 04_analisis.py).
   Las líneas se dibujan, las barras crecen y los puntos aparecen al hacer scroll.
   Con "reducir movimiento" se muestran directamente en su estado final.
   ============================================================================= */
(function () {
  "use strict";
  const S = window.Sitio;
  const d3 = window.d3;

  const CORTOS = {
    EXALMC1: "Pesquera Exalmar", ALICORC1: "Alicorp", CPACASC1: "Cementos Pacasmayo", VOLCABC1: "Volcan",
    GLORIAI1: "Leche Gloria", ENGIEC1: "Engie Energía Perú", UNACEMC1: "UNACEM", LUSURC1: "Luz del Sur",
    AUSTRAC1: "Austral Group", NEXAPEC1: "Nexa Resources Perú", INRETC1: "InRetail Perú", MINSURI1: "Minsur",
    CORAREI1: "Aceros Arequipa", SIDERC1: "Siderperú", BVN: "Buenaventura", FERREYC1: "Ferreycorp",
    CVERDEC1: "Cerro Verde", AIHC1: "Andino Investment H.", ATACOBC1: "Atacocha", BACKUSI1: "Backus",
  };

  function colores() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    return { con: v("--serie-con"), sin: v("--serie-sin"), neutra: v("--serie-neutra"), banda: v("--banda"),
      texto: v("--text"), tenue: v("--muted"), rejilla: v("--grid"), borde: v("--border"), sup: v("--surface") };
  }

  const trimestreTexto = (p) => p.slice(0, 4) + "-T" + p.slice(-1);
  const anioDe = (p) => +p.slice(0, 4);

  // ---------------------------------------------------------------- Infraestructura
  const registro = [];

  function registrar(id, alto, dibujar, opciones) {
    const lienzo = document.getElementById(id);
    if (!lienzo) return;
    const entrada = { lienzo, alto, dibujar, animado: false, ancho: 0, opciones: opciones || {} };
    lienzo.style.minHeight = (typeof alto === "function" ? alto(lienzo.clientWidth) : alto) + "px";
    registro.push(entrada);

    const pintar = (animar) => {
      entrada.ancho = lienzo.clientWidth;
      const h = typeof alto === "function" ? alto(entrada.ancho) : alto;
      lienzo.innerHTML = "";
      lienzo.style.minHeight = h + "px";
      try {
        dibujar(lienzo, entrada.ancho, h, animar && !S.reducirMovimiento());
      } catch (err) {
        console.error(err);
        S.avisoError(lienzo, err.message);
      }
    };
    entrada.pintar = pintar;

    if (window.ScrollTrigger) {
      window.ScrollTrigger.create({
        trigger: lienzo, start: "top 82%", once: true,
        onEnter: () => { entrada.animado = true; pintar(true); },
      });
    } else {
      entrada.animado = true;
      pintar(false);
    }

    let espera;
    new ResizeObserver(() => {
      if (!entrada.animado || Math.abs(lienzo.clientWidth - entrada.ancho) < 4) return;
      clearTimeout(espera);
      espera = setTimeout(() => pintar(false), 150);
    }).observe(lienzo);
  }

  document.addEventListener("cambio-tema", () => {
    registro.forEach((e) => { if (e.animado) e.pintar(false); });
  });

  function svgBase(lienzo, ancho, alto, etiqueta) {
    const svg = d3.select(lienzo).append("svg")
      .attr("viewBox", "0 0 " + ancho + " " + alto).attr("width", ancho).attr("height", alto)
      .attr("role", "img").attr("aria-label", etiqueta);
    return svg;
  }

  function tooltip(lienzo) {
    return d3.select(lienzo).append("div").attr("class", "tooltip").attr("role", "status").attr("aria-live", "polite");
  }
  function moverTooltip(tt, lienzo, x, y, html) {
    tt.html(html).classed("visible", true);
    const nodo = tt.node();
    const w = nodo.offsetWidth, h = nodo.offsetHeight, W = lienzo.clientWidth;
    let left = x + 14, top = y - h - 12;
    if (left + w > W) left = x - w - 14;
    if (left < 0) left = Math.max(0, Math.min(W - w, x - w / 2));
    if (top < 0) top = y + 16;
    tt.style("left", left + "px").style("top", top + "px");
  }
  const fila = (a, b) => '<div class="fila"><span>' + a + "</span><span>" + b + "</span></div>";

  function dibujarLinea(sel, animar, duracion, retraso) {
    sel.each(function () {
      const largo = this.getTotalLength ? this.getTotalLength() : 0;
      if (!animar || !largo) return;
      d3.select(this).attr("stroke-dasharray", largo + " " + largo).attr("stroke-dashoffset", largo)
        .transition().delay(retraso || 0).duration(duracion || 1400).ease(d3.easeCubicOut)
        .attr("stroke-dashoffset", 0)
        .on("end", function () { d3.select(this).attr("stroke-dasharray", null); });
    });
  }

  function ejeY(g, y, ancho, formato, ticks) {
    g.append("g").attr("class", "rejilla").call(d3.axisLeft(y).ticks(ticks || 5).tickSize(-ancho).tickFormat(""));
    g.append("g").attr("class", "eje").call(d3.axisLeft(y).ticks(ticks || 5).tickSize(0).tickPadding(8).tickFormat(formato));
  }

  function tablaDatos(id, columnas, filas) {
    const cont = document.getElementById(id);
    if (!cont) return;
    cont.innerHTML = '<div class="tabla-envoltura"><table class="tabla"><thead><tr>' +
      columnas.map((c) => '<th scope="col">' + c + "</th>").join("") + "</tr></thead><tbody>" +
      filas.map((f) => "<tr>" + f.map((v, i) => (i === 0 ? '<th scope="row">' + v + "</th>" : "<td>" + v + "</td>")).join("") + "</tr>").join("") +
      "</tbody></table></div>";
  }

  // ---------------------------------------------------------------- a) WACC con y sin escudo
  function graficoWACC(serie) {
    registrar("g-wacc", (w) => (w < 560 ? 300 : 380), (lienzo, W, H, animar) => {
      const c = colores();
      const m = { t: 28, r: 16, b: 34, l: 44 };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      const svg = svgBase(lienzo, W, H, "Gráfico de líneas: WACC mediano con y sin escudo fiscal por trimestre, 2013 a 2025. El WACC con escudo queda siempre por debajo del WACC sin escudo.");
      const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
      const x = d3.scaleLinear().domain([0, serie.length - 1]).range([0, w]);
      const minimo = d3.min(serie, (d) => d.con), maximo = d3.max(serie, (d) => d.sin);
      const y = d3.scaleLinear().domain([Math.floor(minimo - 0.5), Math.ceil(maximo + 0.3)]).nice().range([h, 0]);
      ejeY(g, y, w, (v) => S.num(v, 0) + " %");
      const paso = W < 560 ? 3 : W < 900 ? 2 : 1;
      const anios = serie.map((d, i) => ({ i, p: d.p })).filter((d) => d.p.endsWith("1") && (anioDe(d.p) - 2013) % paso === 0);
      g.append("g").attr("class", "eje").attr("transform", "translate(0," + h + ")")
        .call(d3.axisBottom(x).tickValues(anios.map((d) => d.i)).tickFormat((i) => serie[i].p.slice(0, 4)).tickSize(4).tickPadding(6));

      // Cambios de la tasa legal
      const angosto = W < 560;
      [["2015Q1", angosto ? "28 %" : "Tasa 28 %", "end", -5], ["2017Q1", angosto ? "29,5 %" : "Tasa 29,5 %", "start", 5]].forEach(([p, txt, ancla, dx]) => {
        const i = serie.findIndex((d) => d.p === p);
        if (i < 0) return;
        g.append("line").attr("x1", x(i)).attr("x2", x(i)).attr("y1", -6).attr("y2", h)
          .attr("stroke", c.tenue).attr("stroke-dasharray", "3 4").attr("opacity", 0.7);
        g.append("text").attr("class", "etiqueta-tenue").attr("x", x(i) + dx).attr("y", -10).attr("text-anchor", ancla).text(txt);
      });

      const area = d3.area().x((d, i) => x(i)).y0((d) => y(d.sin)).y1((d) => y(d.con)).curve(d3.curveMonotoneX);
      const banda = g.append("path").datum(serie).attr("d", area).attr("fill", c.banda);
      if (animar) banda.attr("opacity", 0).transition().delay(900).duration(900).attr("opacity", 1);

      const linea = (k) => d3.line().x((d, i) => x(i)).y((d) => y(d[k])).curve(d3.curveMonotoneX);
      const lSin = g.append("path").datum(serie).attr("d", linea("sin")).attr("fill", "none")
        .attr("stroke", c.sin).attr("stroke-width", 2.6).attr("stroke-dasharray", "7 5");
      const lCon = g.append("path").datum(serie).attr("d", linea("con")).attr("fill", "none")
        .attr("stroke", c.con).attr("stroke-width", 3.2);
      if (animar) {
        lSin.attr("opacity", 0).transition().delay(500).duration(600).attr("opacity", 1);
        dibujarLinea(lCon, true, 1600);
      }

      // Interacción
      const tt = tooltip(lienzo);
      const regla = g.append("line").attr("y1", 0).attr("y2", h).attr("stroke", c.tenue).attr("opacity", 0);
      const p1 = g.append("circle").attr("r", 5).attr("fill", c.con).attr("opacity", 0);
      const p2 = g.append("circle").attr("r", 5).attr("fill", c.sin).attr("opacity", 0);
      const capa = g.append("rect").attr("width", w).attr("height", h).attr("fill", "transparent").style("cursor", "crosshair");
      function mostrar(px) {
        const i = Math.max(0, Math.min(serie.length - 1, Math.round(x.invert(px))));
        const d = serie[i];
        regla.attr("x1", x(i)).attr("x2", x(i)).attr("opacity", 0.6);
        p1.attr("cx", x(i)).attr("cy", y(d.con)).attr("opacity", 1);
        p2.attr("cx", x(i)).attr("cy", y(d.sin)).attr("opacity", 1);
        moverTooltip(tt, lienzo, x(i) + m.l, y(d.con) + m.t, "<strong>" + trimestreTexto(d.p) + "</strong>" +
          fila("Sin escudo", S.num(d.sin) + " %") + fila("Con escudo", S.num(d.con) + " %") +
          fila("Ahorro", S.num(d.sin - d.con) + " p. p."));
      }
      function ocultar() { tt.classed("visible", false); regla.attr("opacity", 0); p1.attr("opacity", 0); p2.attr("opacity", 0); }
      capa.on("pointermove", (e) => mostrar(d3.pointer(e)[0])).on("pointerleave", ocultar);
    });

    tablaDatos("t-wacc", ["Trimestre", "WACC con escudo (%)", "WACC sin escudo (%)", "Ahorro (p. p.)"],
      serie.map((d) => [trimestreTexto(d.p), S.num(d.con), S.num(d.sin), S.num(d.sin - d.con)]));
  }

  // ---------------------------------------------------------------- b) Ranking de 20 barras
  function graficoRanking(empresas) {
    registrar("g-ranking", (w) => empresas.length * (w < 560 ? 30 : 32) + 44, (lienzo, W, H, animar) => {
      const c = colores();
      const etiqueta = W < 560 ? 128 : 178;
      const m = { t: 6, r: 52, b: 34, l: etiqueta };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      const svg = svgBase(lienzo, W, H, "Gráfico de barras: reducción mediana del WACC por emisora. Pesquera Exalmar tiene la mayor reducción, 1,08 puntos porcentuales; Andino Investment Holding, Atacocha y Backus, cero.");
      const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
      const y = d3.scaleBand().domain(empresas.map((d) => d.t)).range([0, h]).padding(0.28);
      const x = d3.scaleLinear().domain([0, Math.max(1.2, d3.max(empresas, (d) => d.red))]).nice().range([0, w]);
      g.append("g").attr("class", "rejilla").attr("transform", "translate(0," + h + ")")
        .call(d3.axisBottom(x).ticks(W < 560 ? 3 : 6).tickSize(-h).tickFormat(""));
      g.append("g").attr("class", "eje").attr("transform", "translate(0," + h + ")")
        .call(d3.axisBottom(x).ticks(W < 560 ? 3 : 6).tickSize(0).tickPadding(8).tickFormat((v) => S.num(v, 1)));
      svg.append("text").attr("class", "etiqueta-eje").attr("x", m.l + w).attr("y", H - 2).attr("text-anchor", "end").text("puntos porcentuales");

      g.selectAll(".nombre").data(empresas).join("text").attr("class", "etiqueta-dato")
        .attr("x", -10).attr("y", (d) => y(d.t) + y.bandwidth() / 2).attr("dy", "0.35em").attr("text-anchor", "end")
        .style("font-weight", 700).style("fill", c.texto).text((d) => CORTOS[d.t] || d.t);

      const destacadas = new Set(empresas.slice(0, 3).map((d) => d.t));
      const barras = g.selectAll(".barra").data(empresas).join("rect").attr("class", "barra")
        .attr("x", 0).attr("y", (d) => y(d.t)).attr("height", y.bandwidth()).attr("rx", 6)
        .attr("fill", (d) => (destacadas.has(d.t) ? c.con : c.neutra))
        .attr("opacity", (d) => (destacadas.has(d.t) ? 1 : 0.75))
        .attr("width", animar ? 0 : (d) => x(d.red));
      const valores = g.selectAll(".valor").data(empresas).join("text").attr("class", "etiqueta-dato")
        .attr("y", (d) => y(d.t) + y.bandwidth() / 2).attr("dy", "0.35em")
        .attr("x", (d) => x(d.red) + 8).text((d) => S.num(d.red));
      if (animar) {
        barras.transition().delay((d, i) => i * 45).duration(800).ease(d3.easeCubicOut).attr("width", (d) => x(d.red));
        valores.attr("opacity", 0).transition().delay((d, i) => 300 + i * 45).duration(500).attr("opacity", 1);
      }

      const tt = tooltip(lienzo);
      g.selectAll(".zona").data(empresas).join("rect").attr("x", -m.l).attr("width", W).attr("y", (d) => y(d.t))
        .attr("height", y.bandwidth()).attr("fill", "transparent")
        .on("pointermove", (e, d) => {
          const [px, py] = d3.pointer(e, lienzo);
          moverTooltip(tt, lienzo, px, py, "<strong>" + d.n + " (" + d.t + ")</strong>" +
            fila("Reducción", S.num(d.red) + " p. p.") + fila("D/V", S.num(d.dv) + " %") + fila("kd", S.num(d.kd) + " %") +
            fila("ke", S.num(d.ke) + " %") + fila("WACC con / sin", S.num(d.con) + " / " + S.num(d.sin) + " %"));
        })
        .on("pointerleave", () => tt.classed("visible", false));
    });

    tablaDatos("t-ranking", ["Emisora", "Reducción (p. p.)", "D/V (%)", "kd (%)", "ke (%)", "WACC con (%)", "WACC sin (%)"],
      empresas.map((d) => [d.n + " (" + d.t + ")", S.num(d.red), S.num(d.dv), S.num(d.kd), S.num(d.ke), S.num(d.con), S.num(d.sin)]));
  }

  // ---------------------------------------------------------------- c) 20 gráficos pequeños
  function graficoMultiples(empresas, paneles) {
    const grilla = document.getElementById("g-multiples");
    if (!grilla) return;
    grilla.innerHTML = empresas.map((e) =>
      '<figure class="tarjeta mini" style="margin:0"><figcaption class="mini-cabeza"><span class="mini-nombre">' + (CORTOS[e.t] || e.t) +
      '</span><span class="mini-red" title="Reducción mediana del WACC">' + (e.red >= 0.005 ? "−" : "") + S.num(e.red) + " p. p.</span></figcaption>" +
      '<div class="grafico-lienzo" id="m-' + e.t + '"></div></figure>').join("");

    empresas.forEach((e, k) => {
      const datos = paneles[e.t].map((r) => ({ p: r[0], con: r[1], sin: r[2] }));
      registrar("m-" + e.t, 118, (lienzo, W, H, animar) => {
        const c = colores();
        const m = { t: 8, r: 6, b: 18, l: 30 };
        const w = W - m.l - m.r, h = H - m.t - m.b;
        const svg = svgBase(lienzo, W, H, "WACC con y sin escudo de " + e.n + ", 2013 a 2025");
        const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
        const x = d3.scaleLinear().domain([0, 51]).range([0, w]);
        const idx = (p) => (anioDe(p) - 2013) * 4 + (+p.slice(-1) - 1);
        const vals = datos.flatMap((d) => [d.con, d.sin]).filter((v) => v !== null);
        const y = d3.scaleLinear().domain(d3.extent(vals)).nice(3).range([h, 0]);
        g.append("g").attr("class", "rejilla").call(d3.axisLeft(y).ticks(3).tickSize(-w).tickFormat(""));
        const marcas = y.ticks(3).filter((v) => y(v) < h - 8);
        g.append("g").attr("class", "eje").call(d3.axisLeft(y).tickValues(marcas).tickSize(0).tickPadding(5).tickFormat((v) => S.num(v, 0)))
          .selectAll("text").style("font-size", "10px");
        g.append("g").attr("class", "eje").attr("transform", "translate(0," + h + ")")
          .call(d3.axisBottom(x).tickValues([0, 24, 51]).tickFormat((i) => (i === 51 ? "2025" : String(2013 + i / 4))).tickSize(0).tickPadding(5))
          .selectAll("text").style("font-size", "10px").attr("text-anchor", (i) => (i === 0 ? "start" : i === 51 ? "end" : "middle"));
        const linea = (k2) => d3.line().defined((d) => d[k2] !== null).x((d) => x(idx(d.p))).y((d) => y(d[k2]));
        const ls = g.append("path").datum(datos).attr("d", linea("sin")).attr("fill", "none").attr("stroke", c.sin)
          .attr("stroke-width", 1.6).attr("stroke-dasharray", "4 3");
        const lc = g.append("path").datum(datos).attr("d", linea("con")).attr("fill", "none").attr("stroke", c.con).attr("stroke-width", 2);
        if (animar) {
          ls.attr("opacity", 0).transition().delay(300 + k * 40).duration(500).attr("opacity", 1);
          dibujarLinea(lc, true, 1100, k * 40);
        }
      });
    });
  }

  // ---------------------------------------------------------------- d) Dispersión escudo / activos vs D/V
  function graficoDispersion(datos) {
    registrar("g-dispersion", (w) => (w < 560 ? 320 : 400), (lienzo, W, H, animar) => {
      const c = colores();
      const m = { t: 14, r: 16, b: 46, l: 50 };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      const svg = svgBase(lienzo, W, H, "Diagrama de dispersión de " + S.num(datos.n, 0) + " emisora-trimestres: escudo fiscal sobre activos frente al peso de la deuda, con la recta de mínimos cuadrados de pendiente positiva.");
      const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
      const pts = datos.puntos.map((p) => ({ x: p[0], y: p[1], t: p[2] }));
      const x = d3.scaleLinear().domain([0, d3.max(pts, (d) => d.x)]).nice().range([0, w]);
      const y = d3.scaleLinear().domain([0, d3.max(pts, (d) => d.y)]).nice().range([h, 0]);
      ejeY(g, y, w, (v) => S.num(v, 0));
      g.append("g").attr("class", "eje").attr("transform", "translate(0," + h + ")")
        .call(d3.axisBottom(x).ticks(W < 560 ? 4 : 6).tickSize(4).tickPadding(6).tickFormat((v) => S.num(v, 2)));
      svg.append("text").attr("class", "etiqueta-eje").attr("x", m.l + w / 2).attr("y", H - 4).attr("text-anchor", "middle").text("Escudo fiscal / activos (%)");
      svg.append("text").attr("class", "etiqueta-eje").attr("transform", "rotate(-90)").attr("x", -(m.t + h / 2)).attr("y", 13)
        .attr("text-anchor", "middle").text("Peso de la deuda, D/V (%)");

      const puntos = g.append("g").selectAll("circle").data(pts).join("circle")
        .attr("cx", (d) => x(d.x)).attr("cy", (d) => y(d.y)).attr("r", W < 560 ? 2.6 : 3.2)
        .attr("fill", c.sin).attr("opacity", animar ? 0 : 0.5);
      const xmax = x.domain()[1];
      if (animar) puntos.transition().delay((d) => 80 + (d.x / xmax) * 1100).duration(420).attr("opacity", 0.5);

      const x0 = d3.min(pts, (d) => d.x), x1 = d3.max(pts, (d) => d.x);
      const recta = g.append("line").attr("x1", x(x0)).attr("y1", y(datos.intercepto + datos.pendiente * x0))
        .attr("x2", x(x1)).attr("y2", y(datos.intercepto + datos.pendiente * x1))
        .attr("stroke", c.con).attr("stroke-width", 3.2).attr("stroke-linecap", "round");
      dibujarLinea(recta, animar, 900, 1300);

      const tt = tooltip(lienzo);
      const delaunay = d3.Delaunay.from(pts, (d) => x(d.x), (d) => y(d.y));
      const foco = g.append("circle").attr("r", 7).attr("fill", "none").attr("stroke", c.texto).attr("stroke-width", 2).attr("opacity", 0);
      g.append("rect").attr("width", w).attr("height", h).attr("fill", "transparent")
        .on("pointermove", (e) => {
          const [px, py] = d3.pointer(e);
          const d = pts[delaunay.find(px, py)];
          foco.attr("cx", x(d.x)).attr("cy", y(d.y)).attr("opacity", 1);
          moverTooltip(tt, lienzo, x(d.x) + m.l, y(d.y) + m.t, "<strong>" + (CORTOS[d.t] || d.t) + "</strong>" +
            fila("Escudo / activos", S.num(d.x, 3) + " %") + fila("D/V", S.num(d.y) + " %"));
        })
        .on("pointerleave", () => { tt.classed("visible", false); foco.attr("opacity", 0); });
    });
  }

  // ---------------------------------------------------------------- e) Diagnóstico de residuos (4 paneles)
  function panelResiduos(id, etiqueta, configurar) {
    registrar(id, (w) => (w < 560 ? 250 : 280), (lienzo, W, H, animar) => {
      const c = colores();
      const m = { t: 10, r: 12, b: 42, l: 46 };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      const svg = svgBase(lienzo, W, H, etiqueta);
      const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
      configurar({ svg, g, w, h, W, H, m, c, animar });
    });
  }
  function ejesXY(o, x, y, tx, ty, fx, fy) {
    o.g.append("g").attr("class", "rejilla").call(d3.axisLeft(y).ticks(5).tickSize(-o.w).tickFormat(""));
    o.g.append("g").attr("class", "eje").call(d3.axisLeft(y).ticks(5).tickSize(0).tickPadding(6).tickFormat(fy || ((v) => S.num(v, 0))));
    o.g.append("g").attr("class", "eje").attr("transform", "translate(0," + o.h + ")")
      .call(d3.axisBottom(x).ticks(o.W < 560 ? 4 : 6).tickSize(4).tickPadding(6).tickFormat(fx || ((v) => S.num(v, 0))));
    o.svg.append("text").attr("class", "etiqueta-eje").attr("x", o.m.l + o.w / 2).attr("y", o.H - 4).attr("text-anchor", "middle").text(tx);
    o.svg.append("text").attr("class", "etiqueta-eje").attr("transform", "rotate(-90)").attr("x", -(o.m.t + o.h / 2)).attr("y", 12)
      .attr("text-anchor", "middle").text(ty);
  }
  function nube(o, datos, x, y, color) {
    const sel = o.g.append("g").selectAll("circle").data(datos).join("circle")
      .attr("cx", (d) => x(d[0])).attr("cy", (d) => y(d[1])).attr("r", 2.4).attr("fill", color).attr("opacity", o.animar ? 0 : 0.5);
    if (o.animar) sel.transition().delay((d, i) => 100 + (i % 120) * 8).duration(400).attr("opacity", 0.5);
  }

  function graficoResiduos(r) {
    panelResiduos("g-res-hist", "Histograma de los residuos del modelo con efectos fijos de empresa", (o) => {
      const x = d3.scaleLinear().domain([r.hist[0].x0, r.hist[r.hist.length - 1].x1]).nice().range([0, o.w]);
      const y = d3.scaleLinear().domain([0, d3.max(r.hist, (d) => d.n)]).nice().range([o.h, 0]);
      ejesXY(o, x, y, "Residuo (puntos de D/V)", "Frecuencia");
      const barras = o.g.selectAll("rect.b").data(r.hist).join("rect").attr("class", "b")
        .attr("x", (d) => x(d.x0) + 1).attr("width", (d) => Math.max(0, x(d.x1) - x(d.x0) - 2)).attr("rx", 3)
        .attr("fill", o.c.con).attr("y", o.animar ? o.h : (d) => y(d.n)).attr("height", o.animar ? 0 : (d) => o.h - y(d.n));
      if (o.animar) barras.transition().delay((d, i) => i * 25).duration(700).ease(d3.easeCubicOut)
        .attr("y", (d) => y(d.n)).attr("height", (d) => o.h - y(d.n));
    });
    panelResiduos("g-res-qq", "Gráfico cuantil-cuantil de los residuos estandarizados frente a la distribución normal", (o) => {
      const ext = d3.extent(r.qq.flat());
      const x = d3.scaleLinear().domain(d3.extent(r.qq, (d) => d[0])).nice().range([0, o.w]);
      const y = d3.scaleLinear().domain(ext).nice().range([o.h, 0]);
      ejesXY(o, x, y, "Cuantiles teóricos (normal)", "Residuos estandarizados");
      const lo = Math.max(x.domain()[0], y.domain()[0]), hi = Math.min(x.domain()[1], y.domain()[1]);
      const diag = o.g.append("line").attr("x1", x(lo)).attr("y1", y(lo)).attr("x2", x(hi)).attr("y2", y(hi))
        .attr("stroke", o.c.con).attr("stroke-width", 2.4);
      dibujarLinea(diag, o.animar, 800);
      nube(o, r.qq, x, y, o.c.sin);
    });
    panelResiduos("g-res-ajust", "Residuos frente a valores ajustados del modelo con efectos fijos de empresa", (o) => {
      const x = d3.scaleLinear().domain(d3.extent(r.ajustados, (d) => d[0])).nice().range([0, o.w]);
      const y = d3.scaleLinear().domain(d3.extent(r.ajustados, (d) => d[1])).nice().range([o.h, 0]);
      ejesXY(o, x, y, "Valor ajustado de D/V (%)", "Residuo");
      const cero = o.g.append("line").attr("x1", 0).attr("x2", o.w).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", o.c.con).attr("stroke-width", 2.4);
      dibujarLinea(cero, o.animar, 700);
      nube(o, r.ajustados, x, y, o.c.sin);
    });
    panelResiduos("g-res-rezago", "Residuo frente a su rezago de un trimestre en la misma emisora", (o) => {
      const pts = r.rezago.puntos;
      const ext = d3.extent(pts.flat());
      const x = d3.scaleLinear().domain(ext).nice().range([0, o.w]);
      const y = d3.scaleLinear().domain(ext).nice().range([o.h, 0]);
      ejesXY(o, x, y, "Residuo del trimestre anterior", "Residuo");
      o.g.append("line").attr("x1", 0).attr("x2", o.w).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", o.c.tenue).attr("stroke-dasharray", "3 4");
      o.g.append("line").attr("y1", 0).attr("y2", o.h).attr("x1", x(0)).attr("x2", x(0)).attr("stroke", o.c.tenue).attr("stroke-dasharray", "3 4");
      nube(o, pts, x, y, o.c.sin);
    });
  }

  // ---------------------------------------------------------------- f) Coeficiente del escudo con IC al 95 %
  function graficoCoeficientes(coef) {
    const mods = coef.modelos;
    registrar("g-coef", (w) => (w < 560 ? 250 : 260), (lienzo, W, H, animar) => {
      const c = colores();
      const etiqueta = W < 560 ? 118 : 160;
      const m = { t: 10, r: 24, b: 42, l: etiqueta };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      const svg = svgBase(lienzo, W, H, "Coeficiente del escudo fiscal con intervalos de confianza al 95 %: 47,944 con el escudo del mismo trimestre, 35,576 con el de un trimestre antes y 23,675 con el de cuatro trimestres antes. Ningún intervalo incluye el cero.");
      const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
      const y = d3.scaleBand().domain(mods.map((d) => d.etiqueta)).range([0, h]).padding(0.5);
      const x = d3.scaleLinear().domain([0, d3.max(mods, (d) => d.ls) * 1.08]).nice().range([0, w]);
      g.append("g").attr("class", "rejilla").attr("transform", "translate(0," + h + ")").call(d3.axisBottom(x).ticks(W < 560 ? 4 : 6).tickSize(-h).tickFormat(""));
      g.append("g").attr("class", "eje").attr("transform", "translate(0," + h + ")").call(d3.axisBottom(x).ticks(W < 560 ? 4 : 6).tickSize(0).tickPadding(8).tickFormat((v) => S.num(v, 0)));
      svg.append("text").attr("class", "etiqueta-eje").attr("x", W < 560 ? W - m.r : m.l + w / 2).attr("y", H - 4).attr("text-anchor", W < 560 ? "end" : "middle")
        .text(W < 560 ? "Coeficiente sobre D/V" : "Coeficiente del escudo fiscal / activos sobre D/V");
      g.append("line").attr("x1", x(0)).attr("x2", x(0)).attr("y1", 0).attr("y2", h).attr("stroke", c.tenue).attr("stroke-width", 2);
      g.selectAll(".nombre").data(mods).join("text").attr("class", "etiqueta-dato").style("font-weight", 800)
        .attr("x", -12).attr("y", (d) => y(d.etiqueta) + y.bandwidth() / 2).attr("dy", "0.35em").attr("text-anchor", "end").text((d) => d.etiqueta);

      const filas = g.selectAll(".f").data(mods).join("g").attr("transform", (d) => "translate(0," + (y(d.etiqueta) + y.bandwidth() / 2) + ")");
      const bigote = filas.append("line").attr("stroke", c.con).attr("stroke-width", 4).attr("stroke-linecap", "round")
        .attr("x1", (d) => x(animar ? d.b : d.li)).attr("x2", (d) => x(animar ? d.b : d.ls));
      const punto = filas.append("circle").attr("cx", (d) => x(d.b)).attr("r", animar ? 0 : 9)
        .attr("fill", c.con).attr("stroke", c.sup).attr("stroke-width", 3);
      const valor = filas.append("text").attr("class", "etiqueta-dato").attr("x", (d) => x(d.b)).attr("y", -16)
        .attr("text-anchor", "middle").text((d) => S.num(d.b, 3));
      const ic = filas.append("text").attr("class", "etiqueta-tenue").attr("x", (d) => x(d.b)).attr("y", 26)
        .attr("text-anchor", "middle").text((d) => "[" + S.num(d.li, 1) + " ; " + S.num(d.ls, 1) + "]");
      if (animar) {
        punto.transition().delay((d, i) => i * 160).duration(450).ease(d3.easeBackOut).attr("r", 9);
        bigote.transition().delay((d, i) => 250 + i * 160).duration(800).ease(d3.easeCubicOut)
          .attr("x1", (d) => x(d.li)).attr("x2", (d) => x(d.ls));
        valor.attr("opacity", 0).transition().delay((d, i) => 200 + i * 160).duration(400).attr("opacity", 1);
        ic.attr("opacity", 0).transition().delay((d, i) => 900 + i * 160).duration(400).attr("opacity", 1);
      }
    });
    tablaDatos("t-coef", ["Escudo usado", "Coeficiente", "Error estándar", "IC 95 % inferior", "IC 95 % superior", "Observaciones"],
      mods.map((d) => [d.etiqueta, S.num(d.b, 3), S.num(d.ee, 3), S.num(d.li, 3), S.num(d.ls, 3), S.num(d.n, 0)]));
    const t = document.getElementById("coef-tcrit");
    if (t) t.textContent = S.num(coef.t_critico, 3);
  }

  // ---------------------------------------------------------------- g) Tasa efectiva y tasa legal por año
  function graficoTasas(tasas) {
    registrar("g-tasas", (w) => (w < 560 ? 300 : 360), (lienzo, W, H, animar) => {
      const c = colores();
      const m = { t: 22, r: 16, b: 34, l: 44 };
      const w = W - m.l - m.r, h = H - m.t - m.b;
      const svg = svgBase(lienzo, W, H, "Gráfico de líneas: tasa efectiva mediana y tasa legal del impuesto a la renta por año, 2013 a 2025. La tasa efectiva sigue de cerca a la legal.");
      const g = svg.append("g").attr("transform", "translate(" + m.l + "," + m.t + ")");
      const x = d3.scalePoint().domain(tasas.map((d) => d.anio)).range([0, w]).padding(0.4);
      const vals = tasas.flatMap((d) => [d.legal, d.efectiva]);
      const y = d3.scaleLinear().domain([Math.floor(d3.min(vals) - 1.5), Math.ceil(d3.max(vals) + 1)]).nice().range([h, 0]);
      ejeY(g, y, w, (v) => S.num(v, 0) + " %");
      g.append("g").attr("class", "eje").attr("transform", "translate(0," + h + ")")
        .call(d3.axisBottom(x).tickSize(0).tickPadding(10).tickFormat((a) => (W < 560 && a % 2 === 0 ? "" : String(a))));

      // Brecha efectiva − legal
      const brechas = g.selectAll(".brecha").data(tasas).join("line").attr("x1", (d) => x(d.anio)).attr("x2", (d) => x(d.anio))
        .attr("y1", (d) => y(d.legal)).attr("y2", (d) => y(animar ? d.legal : d.efectiva))
        .attr("stroke", c.tenue).attr("stroke-width", 2).attr("opacity", 0.55);
      const escalon = d3.line().x((d) => x(d.anio)).y((d) => y(d.legal)).curve(d3.curveStepAfter);
      const ext = tasas.concat([{ anio: tasas[tasas.length - 1].anio, legal: tasas[tasas.length - 1].legal }]);
      const lLegal = g.append("path").datum(ext).attr("d", escalon).attr("fill", "none").attr("stroke", c.sin)
        .attr("stroke-width", 2.6).attr("stroke-dasharray", "7 5");
      const lEf = g.append("path").datum(tasas).attr("d", d3.line().x((d) => x(d.anio)).y((d) => y(d.efectiva)))
        .attr("fill", "none").attr("stroke", c.con).attr("stroke-width", 3);
      const puntos = g.selectAll(".pt").data(tasas).join("circle").attr("cx", (d) => x(d.anio)).attr("cy", (d) => y(d.efectiva))
        .attr("r", animar ? 0 : 5.5).attr("fill", c.con).attr("stroke", c.sup).attr("stroke-width", 2);
      if (W >= 760) {
        const etiquetas = g.selectAll(".et").data(tasas).join("text").attr("class", "etiqueta-dato").attr("text-anchor", "middle")
          .attr("x", (d) => x(d.anio)).attr("y", (d) => y(d.efectiva) + (d.efectiva >= d.legal ? -12 : 20)).style("font-size", "11px")
          .text((d) => S.num(d.efectiva, 1));
        if (animar) etiquetas.attr("opacity", 0).transition().delay((d, i) => 900 + i * 50).duration(300).attr("opacity", 1);
      }
      if (animar) {
        lLegal.attr("opacity", 0).transition().duration(500).attr("opacity", 1);
        dibujarLinea(lEf, true, 1300, 300);
        puntos.transition().delay((d, i) => 300 + i * 90).duration(350).ease(d3.easeBackOut).attr("r", 5.5);
        brechas.transition().delay((d, i) => 600 + i * 70).duration(500).attr("y2", (d) => y(d.efectiva));
      }

      const tt = tooltip(lienzo);
      g.selectAll(".zona").data(tasas).join("rect").attr("x", (d) => x(d.anio) - x.step() / 2).attr("width", x.step())
        .attr("y", 0).attr("height", h).attr("fill", "transparent")
        .on("pointermove", (e, d) => {
          moverTooltip(tt, lienzo, x(d.anio) + m.l, y(d.efectiva) + m.t, "<strong>" + d.anio + "</strong>" +
            fila("Tasa efectiva", S.num(d.efectiva) + " %") + fila("Tasa legal", S.num(d.legal, 1) + " %") +
            fila("Diferencia", S.num(d.efectiva - d.legal) + " p. p."));
        })
        .on("pointerleave", () => tt.classed("visible", false));
    });
    tablaDatos("t-tasas", ["Año", "Tasa legal (%)", "Tasa efectiva mediana (%)", "Escudo / activos (%)", "WACC con (%)", "WACC sin (%)", "Reducción (p. p.)"],
      tasas.map((d) => [d.anio, S.num(d.legal, 1), S.num(d.efectiva), S.num(d.escudo), S.num(d.con), S.num(d.sin), S.num(d.red)]));
  }

  // ---------------------------------------------------------------- Arranque
  async function iniciar() {
    if (!d3) return;
    const base = "assets/data/";
    const quiere = (id) => document.getElementById(id);
    try {
      const tareas = [];
      if (quiere("g-wacc")) tareas.push(S.cargarJSON(base + "serie_wacc.json").then(graficoWACC));
      if (quiere("g-ranking") || quiere("g-multiples")) {
        tareas.push(Promise.all([S.cargarJSON(base + "empresas.json"), quiere("g-multiples") ? S.cargarJSON(base + "paneles.json") : null])
          .then(([e, p]) => { graficoRanking(e); if (p) graficoMultiples(e, p); }));
      }
      if (quiere("g-dispersion")) tareas.push(S.cargarJSON(base + "dispersion.json").then(graficoDispersion));
      if (quiere("g-res-hist")) tareas.push(S.cargarJSON(base + "residuos.json").then(graficoResiduos));
      if (quiere("g-coef")) tareas.push(S.cargarJSON(base + "coeficientes.json").then(graficoCoeficientes));
      if (quiere("g-tasas")) tareas.push(S.cargarJSON(base + "tasas.json").then(graficoTasas));
      await Promise.all(tareas);
      if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    } catch (err) {
      console.error(err);
      document.querySelectorAll(".grafico-lienzo").forEach((el) => { if (!el.childElementCount) S.avisoError(el, err.message); });
    }
  }

  document.addEventListener("DOMContentLoaded", () => { setTimeout(iniciar, 0); });
})();
