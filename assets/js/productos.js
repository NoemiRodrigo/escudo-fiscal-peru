/* productos.js — Galería de los 20 pósteres (datos de assets/data/posteres.json) */
(function () {
  "use strict";
  const S = window.Sitio;

  function tarjeta(p) {
    const num = p.NumPoster;
    const pdf = S.rutaURL(p.pdf);
    const anio = (p.Revista.match(/(\d{4})\s*$/) || [])[1] || "";
    const revista = p.Revista.replace(/\s*·\s*\d{4}\s*$/, "");
    return '<article class="tarjeta poster" data-texto="' + S.escapar((p.TituloES + " " + p.TituloEN + " " + p.Autores + " " + p.Revista).toLowerCase()) + '">' +
      '<a class="poster-mini" href="' + pdf + '" target="_blank" rel="noopener" aria-label="Abrir el póster ' + num + ' en PDF">' +
      '<img src="assets/img/posteres/poster_' + num + '.webp" width="560" height="792" alt="Miniatura del póster ' + num + ": " + S.escapar(p.TituloES.replace(/<[^>]+>/g, "")) + '" loading="lazy" decoding="async"></a>' +
      '<div class="poster-cuerpo">' +
      '<div class="flex flex-wrap gap-2"><span class="chip chip-verde">Póster ' + num + "</span>" + (anio ? '<span class="chip">' + anio + "</span>" : "") + "</div>" +
      "<h3>" + p.TituloES + "</h3>" +
      '<p class="poster-meta"><strong style="color:var(--text)">' + p.Autores + "</strong><br>" + revista + "</p>" +
      '<p class="poster-meta" lang="en" style="font-style:italic">' + p.TituloEN + "</p>" +
      '<div class="acciones">' +
      '<a class="btn btn-primario btn-chico" href="' + pdf + '" target="_blank" rel="noopener">' + S.icono("ojo") + "Ver póster</a>" +
      '<a class="btn btn-secundario btn-chico" href="' + pdf + '" download aria-label="Descargar el póster ' + num + '">' + S.icono("descargar") + "PDF</a>" +
      '<a class="btn btn-enlace btn-chico" href="https://doi.org/' + encodeURI(p.DOI) + '" target="_blank" rel="noopener" aria-label="Artículo original en inglés, DOI ' + S.escapar(p.DOI) + '">' +
      S.icono("externo") + "DOI</a></div></div></article>";
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const lista = document.getElementById("lista-posteres");
    const conteo = document.getElementById("conteo-posteres");
    const buscar = document.getElementById("buscar-poster");
    try {
      const posteres = await S.cargarJSON("assets/data/posteres.json");
      lista.innerHTML = posteres.map(tarjeta).join("");
      const tarjetas = [...lista.children];
      const actualizar = () => {
        const q = buscar.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
        let visibles = 0;
        tarjetas.forEach((t) => {
          const ok = !q || t.dataset.texto.normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q);
          t.hidden = !ok;
          if (ok) visibles++;
        });
        conteo.textContent = q ? visibles + " de " + tarjetas.length + " pósteres" : tarjetas.length + " pósteres";
      };
      buscar.addEventListener("input", actualizar);
      actualizar();
      if (window.gsap && !S.reducirMovimiento()) {
        window.gsap.fromTo(tarjetas, { opacity: 0, y: 24 }, {
          opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power2.out",
          scrollTrigger: { trigger: lista, start: "top 85%", once: true },
        });
      }
    } catch (err) {
      S.avisoError(lista, err.message);
    }
  });
})();
