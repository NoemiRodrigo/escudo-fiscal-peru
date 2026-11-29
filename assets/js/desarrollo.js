/* desarrollo.js — Explorador de las plantillas LaTeX (2_DESARROLLO) */
(function () {
  "use strict";
  const RAIZ = "entrega/2_DESARROLLO_NOEMI_JULIA_RODRIGO_QUINTO";
  document.addEventListener("DOMContentLoaded", () => {
    const exp = window.Explorador.montar(document.getElementById("explorador"), {
      raiz: RAIZ, nombreRaiz: "2_DESARROLLO", inicial: RAIZ + "/01_Template_articulo/main.tex",
    });
    document.querySelectorAll("[data-ir]").forEach((b) => b.addEventListener("click", () => {
      exp.abrirCarpeta(RAIZ + "/" + b.dataset.ir);
      exp.abrirArchivo(RAIZ + "/" + b.dataset.abrir);
      document.getElementById("explorador-seccion").scrollIntoView({ behavior: window.Sitio.reducirMovimiento() ? "auto" : "smooth" });
    }));
  });
})();
