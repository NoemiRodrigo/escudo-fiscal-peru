# =============================================================================
# generar_datos.py — Datos para los gráficos animados de la página web
# Proyecto web: El escudo fiscal y su efecto sobre el costo de capital de las empresas peruanas
# Estudiante: Noemi Julia Rodrigo Quinto (2024200521A) · Finanzas I · UNCP
#
# Lee la base procesada y las tablas de salidas de la entrega (sin modificarlas) y
# exporta archivos JSON en assets/data/. Aplica los mismos criterios de 04_analisis.py:
#   - tasa efectiva y kd sin atípicos (columnas atipico_tasa_efectiva y atipico_kd)
#   - muestra de regresión sin atípicos de kd y con el ROA recortado en los percentiles 1 y 99
#   - errores estándar agrupados por empresa y distribución t con G - 1 grados de libertad
# Al final comprueba que las cifras coinciden con las del artículo.
#
# Uso (desde la carpeta del proyecto web):  python scripts/generar_datos.py
# Requiere: pandas, numpy y scipy (los mismos de requirements.txt de la entrega)
# =============================================================================
import csv
import json
import re
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import stats

RAIZ = Path(__file__).resolve().parents[1]
ENTREGA = RAIZ / "entrega"
BASE = ENTREGA / "3_BASE_DATOS_CODIGO_NOEMI_JULIA_RODRIGO_QUINTO"
POSTERES_TEX = ENTREGA / "2_DESARROLLO_NOEMI_JULIA_RODRIGO_QUINTO" / "04_Templates_posteres_en_espanol"
POSTERES_PDF = ENTREGA / "1_PRODUCTOS_NOEMI_JULIA_RODRIGO_QUINTO" / "04_Posteres_en_espanol"
PROCESADO = BASE / "datos_procesados" / "datos_procesados_2024200521A.csv"
SALIDAS = BASE / "salidas"
DESTINO = RAIZ / "assets" / "data"

WINSOR_INFERIOR = 0.01
WINSOR_SUPERIOR = 0.99

# Nombres de las emisoras tal como aparecen en la Tabla de emisoras del artículo
EMPRESAS = {
    "AIHC1": "Andino Investment Holding", "ALICORC1": "Alicorp", "ATACOBC1": "Compañía Minera Atacocha",
    "AUSTRAC1": "Austral Group", "BACKUSI1": "Unión de Cervecerías Backus y Johnston",
    "BVN": "Compañía de Minas Buenaventura", "CORAREI1": "Corporación Aceros Arequipa",
    "CPACASC1": "Cementos Pacasmayo", "CVERDEC1": "Sociedad Minera Cerro Verde", "ENGIEC1": "Engie Energía Perú",
    "FERREYC1": "Ferreycorp", "GLORIAI1": "Leche Gloria", "INRETC1": "InRetail Perú", "LUSURC1": "Luz del Sur",
    "MINSURI1": "Minsur", "NEXAPEC1": "Nexa Resources Perú", "SIDERC1": "Siderperú", "UNACEMC1": "UNACEM",
    "VOLCABC1": "Volcan Compañía Minera", "EXALMC1": "Pesquera Exalmar",
}


def r(x, n=6):
    # Redondeo para JSON (6 decimales, para no redondear dos veces al mostrar 2); NaN pasa a null
    return None if x is None or (isinstance(x, float) and np.isnan(x)) else round(float(x), n)


def guardar(nombre, datos):
    DESTINO.mkdir(parents=True, exist_ok=True)
    ruta = DESTINO / f"{nombre}.json"
    ruta.write_text(json.dumps(datos, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"  {ruta.relative_to(RAIZ)}  ({ruta.stat().st_size / 1024:.1f} KB)")


def mco_cluster(y, X, grupos):
    # Igual que en 04_analisis.py: MCO con errores agrupados por empresa y t con G - 1 g. l.
    n, k = X.shape
    b = np.linalg.lstsq(X, y, rcond=None)[0]
    e = y - X @ b
    xtx_inv = np.linalg.pinv(X.T @ X)
    ids = np.unique(grupos)
    carne = np.zeros((k, k))
    for g in ids:
        s = X[grupos == g].T @ e[grupos == g]
        carne += np.outer(s, s)
    G = len(ids)
    c = (G / (G - 1)) * ((n - 1) / (n - k))
    V = c * xtx_inv @ carne @ xtx_inv
    ee = np.sqrt(np.diag(V))
    p = 2 * stats.t.sf(np.abs(b / ee), G - 1)
    return b, ee, p, e, X @ b, G


def indice_trimestre(periodo):
    return int(periodo[:4]) * 4 + int(periodo[-1]) - 1


def con_rezago(m, d, variable, rezago):
    previo = d[["ticker", "periodo", variable]].copy()
    previo["q"] = previo["periodo"].map(indice_trimestre) + rezago
    previo = previo.rename(columns={variable: f"{variable}_r{rezago}"}).drop(columns="periodo")
    m = m.copy()
    m["q"] = m["periodo"].map(indice_trimestre)
    return m.merge(previo, on=["ticker", "q"], how="left")


def leer_tabla(nombre):
    # Valores del CSV; título y nota se toman del .tex de la misma tabla (los que usa el artículo)
    with open(SALIDAS / f"{nombre}.csv", encoding="utf-8-sig", newline="") as f:
        filas = list(csv.reader(f))
    tex = (SALIDAS / f"{nombre}.tex").read_text(encoding="utf-8")
    titulo = re.search(r"\\caption\{([^}]*)\}", tex)
    nota = re.search(r"\\textit\{Nota\.\}\s*(.*?)\n\\end\{table\}", tex, re.S)
    nota = nota.group(1).replace("\\%", "%").replace("$-$", "−").replace("\\textasciicircum{}", "^") if nota else ""
    nota = re.sub(r"\\[a-zA-Z]+\{([^{}]*)\}", r"\1", nota).replace("$", "").replace("\\,", " ")
    return {"titulo": titulo.group(1) if titulo else nombre, "nota": re.sub(r"\s+", " ", nota).strip(),
            "columnas": filas[0], "filas": filas[1:]}


def leer_posteres():
    campos = ["NumPoster", "TituloES", "TituloEN", "Autores", "Revista", "Muestra", "Periodo", "FuenteDatos",
              "Metodo", "Objetivo", "CifraValor", "CifraTexto", "ReferenciaAPA", "DOI"]
    lista = []
    for tex in sorted(POSTERES_TEX.glob("poster_[0-9][0-9].tex")):
        texto = tex.read_text(encoding="utf-8")
        p = {"archivo": tex.name}
        for c in campos:
            # \renewcommand{\Campo}{valor}; el valor puede tener llaves anidadas de un nivel
            m = re.search(r"\\renewcommand\{\\" + c + r"\}\{((?:[^{}]|\{[^{}]*\})*)\}", texto)
            p[c] = limpiar_latex(m.group(1)) if m else ""
        pdf = sorted(POSTERES_PDF.glob(f"Poster_{p['NumPoster']}_*.pdf"))
        p["pdf"] = pdf[0].relative_to(RAIZ).as_posix() if pdf else ""
        p["bytes"] = pdf[0].stat().st_size if pdf else 0
        lista.append(p)
    return lista


def limpiar_latex(s):
    s = s.replace("---", "—").replace("--", "–").replace("~", " ").replace("\\&", "&").replace("\\%", "%")
    s = re.sub(r"\\textit\{([^{}]*)\}", r"<i>\1</i>", s)
    s = re.sub(r"\\emph\{([^{}]*)\}", r"<i>\1</i>", s)
    s = re.sub(r"\\textbf\{([^{}]*)\}", r"<b>\1</b>", s)
    s = s.replace("\\texttimes{}", "×").replace("\\texttimes", "×").replace("\\,", " ")
    s = re.sub(r"\$([^$]*)\$", r"\1", s)
    s = re.sub(r"\\[a-zA-Z]+\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\\[a-zA-Z]+", "", s).replace("{", "").replace("}", "")
    return re.sub(r"\s+", " ", s).strip()


def leer_hashes():
    texto = (BASE / "README.md").read_text(encoding="utf-8")
    seccion = texto.split("## 5.")[1].split("##")[0]
    return [{"archivo": a, "hash": h} for a, h in re.findall(r"`([^`]+)`\**\s*\|\s*\**`([0-9a-f]{64})`", seccion)]


def main():
    print("Leyendo", PROCESADO.relative_to(RAIZ))
    d = pd.read_csv(PROCESADO)
    d["emisora"] = d["ticker"].str.replace(".LM", "", regex=False)

    # Mismos pasos que main() de 04_analisis.py
    d["roa"] = np.where(d["activo_total"] > 0, d["utilidad_antes_impuestos"] * 4 / d["activo_total"] * 100, np.nan)
    d.loc[d["atipico_tasa_efectiva"] == 1, "tasa_efectiva"] = np.nan
    d.loc[d["atipico_kd"] == 1, "kd"] = np.nan

    # ---- Resumen (cifras del hero) ----
    med = d[["wacc", "wacc_sin_escudo", "reduccion_wacc", "tasa_efectiva"]].median()
    resumen = {
        "observaciones": int(len(d)), "emisoras": int(d["ticker"].nunique()),
        "trimestres": int(d["periodo"].nunique()), "inicio": d["periodo"].min(), "fin": d["periodo"].max(),
        "wacc": r(med["wacc"]), "wacc_sin_escudo": r(med["wacc_sin_escudo"]),
        "reduccion": r(med["reduccion_wacc"]), "tasa_efectiva": r(med["tasa_efectiva"]),
    }

    # ---- a) Serie trimestral de medianas ----
    s = d.groupby("periodo")[["wacc", "wacc_sin_escudo"]].median()
    serie = [{"p": p, "con": r(f.wacc), "sin": r(f.wacc_sin_escudo)} for p, f in s.iterrows()]

    # ---- b) Medianas por emisora (Tabla 3) ----
    t3 = d.groupby("emisora")[["peso_deuda", "kd", "ke", "wacc", "wacc_sin_escudo", "reduccion_wacc"]].median()
    t3 = t3.sort_values("reduccion_wacc", ascending=False)
    empresas = [{"t": e, "n": EMPRESAS.get(e, e), "dv": r(f.peso_deuda * 100), "kd": r(f.kd), "ke": r(f.ke),
                 "con": r(f.wacc), "sin": r(f.wacc_sin_escudo), "red": r(f.reduccion_wacc)}
                for e, f in t3.iterrows()]

    # ---- c) Series de cada emisora ----
    paneles = {}
    for e in t3.index:
        g = d[d["emisora"] == e].sort_values("periodo")
        paneles[e] = [[p, r(a), r(b)] for p, a, b in zip(g["periodo"], g["wacc"], g["wacc_sin_escudo"])]

    # ---- Muestra de regresión (igual que tabla_regresion) ----
    m = d.dropna(subset=["peso_deuda", "escudo_fiscal_activos", "roa", "riesgo_pais"]).copy()
    m = m[m["atipico_kd"] == 0]
    li, ls = m["roa"].quantile([WINSOR_INFERIOR, WINSOR_SUPERIOR])
    m["roa"] = m["roa"].clip(li, ls)
    m = m.reset_index(drop=True)
    vars_x = ["escudo_fiscal_activos", "roa", "riesgo_pais", "tasa_legal"]
    y = m["peso_deuda"].values * 100
    grupos = m["ticker"].values
    ef = pd.get_dummies(m["ticker"], drop_first=True, dtype=float).values
    X2 = np.hstack([np.ones((len(m), 1)), m[vars_x].values, ef])
    b2, ee2, p2, e2, ajust2, G = mco_cluster(y, X2, grupos)
    tcrit = float(stats.t.ppf(0.975, G - 1))

    # ---- d) Dispersión (igual que figura_dispersion: x recortado en p99 solo para la vista) ----
    x = m["escudo_fiscal_activos"].clip(upper=m["escudo_fiscal_activos"].quantile(0.99))
    pend, inter = np.polyfit(x, y, 1)
    dispersion = {"n": int(len(m)), "pendiente": r(pend), "intercepto": r(inter),
                  "puntos": [[r(a), r(b), t.replace(".LM", "")] for a, b, t in zip(x, y, m["ticker"])]}

    # ---- e) Residuos del modelo (2) con efectos fijos de empresa ----
    m["q"] = m["periodo"].map(indice_trimestre)
    m["u"], m["yhat"] = e2, ajust2
    orden = m.sort_values(["ticker", "q"])
    previo = orden.groupby("ticker")["u"].shift(1)
    consecutivo = (orden.groupby("ticker")["q"].diff() == 1)
    rez = pd.DataFrame({"u": orden["u"], "u_r": previo})[consecutivo].dropna()
    u_std = (e2 - e2.mean()) / e2.std(ddof=1)
    teor = stats.norm.ppf((np.arange(1, len(e2) + 1) - 0.5) / len(e2))
    conteo, bordes = np.histogram(e2, bins=30)
    rho = float(np.corrcoef(rez["u"], rez["u_r"])[0, 1])
    residuos = {
        "n": int(len(e2)), "media": r(e2.mean(), 6), "de": r(e2.std(ddof=1)),
        "hist": [{"x0": r(bordes[i]), "x1": r(bordes[i + 1]), "n": int(c)} for i, c in enumerate(conteo)],
        "qq": [[r(a), r(b)] for a, b in zip(teor, np.sort(u_std))],
        "ajustados": [[r(a), r(b)] for a, b in zip(ajust2, e2)],
        "rezago": {"n": int(len(rez)), "rho": r(rho),
                   "puntos": [[r(a), r(b)] for a, b in zip(rez["u_r"], rez["u"])]},
    }

    # ---- f) Coeficiente del escudo: mismo trimestre, 1 y 4 trimestres antes ----
    coef = [{"etiqueta": "Mismo trimestre", "b": r(b2[1]), "ee": r(ee2[1]), "p": r(p2[1], 6), "n": int(len(m))}]
    for rezago in [1, 4]:
        rr = con_rezago(m.drop(columns=["q"]), d, "escudo_fiscal_activos", rezago)
        rr = rr.dropna(subset=[f"escudo_fiscal_activos_r{rezago}"])
        Xr = np.hstack([np.ones((len(rr), 1)), rr[[f"escudo_fiscal_activos_r{rezago}"] + vars_x[1:]].values,
                        pd.get_dummies(rr["ticker"], drop_first=True, dtype=float).values])
        br, eer, pr, _, _, _ = mco_cluster(rr["peso_deuda"].values * 100, Xr, rr["ticker"].values)
        texto = "1 trimestre antes" if rezago == 1 else "4 trimestres antes"
        coef.append({"etiqueta": texto, "b": r(br[1]), "ee": r(eer[1]), "p": r(pr[1], 6), "n": int(len(rr))})
    for c in coef:
        c["li"], c["ls"] = r(c["b"] - tcrit * c["ee"]), r(c["b"] + tcrit * c["ee"])
    coeficientes = {"t_critico": r(tcrit), "gl": G - 1, "modelos": coef}

    # ---- g) Tasa efectiva y tasa legal por año (Tabla 2) ----
    t2 = d.groupby("anio")[["tasa_legal", "tasa_efectiva", "escudo_fiscal_activos", "wacc", "wacc_sin_escudo",
                            "reduccion_wacc"]].median()
    tasas = [{"anio": int(a), "legal": r(f.tasa_legal), "efectiva": r(f.tasa_efectiva),
              "escudo": r(f.escudo_fiscal_activos), "con": r(f.wacc), "sin": r(f.wacc_sin_escudo),
              "red": r(f.reduccion_wacc)} for a, f in t2.iterrows()]

    # ---- Comprobación contra el artículo ----
    esperado = {"wacc": 6.91, "wacc_sin_escudo": 7.55, "reduccion": 0.49, "tasa_efectiva": 29.25}
    for k, v in esperado.items():
        assert round(resumen[k], 2) == v, f"{k}: {resumen[k]} ≠ {v}"
    assert [round(e["red"], 2) for e in empresas[:3]] == [1.08, 1.03, 0.96]
    assert resumen["observaciones"] == 1039 and resumen["emisoras"] == 20 and resumen["trimestres"] == 52
    assert len(m) == 1015, len(m)
    assert [round(c["b"], 3) for c in coef] == [47.944, 35.576, 23.675], coef
    assert round(empresas[0]["red"], 2) == 1.08 and empresas[0]["t"] == "EXALMC1"
    assert round(min(t["con"] for t in tasas), 2) == 5.60 and round(max(t["con"] for t in tasas), 2) == 8.08
    print("Comprobación: las cifras coinciden con el artículo "
          "(6,91 % · 7,55 % · 0,49 p. p. · 29,25 % · n = 1 039 y 1 015 · b = 47,944 / 35,576 / 23,675)")

    print("Escribiendo JSON:")
    guardar("resumen", resumen)
    guardar("serie_wacc", serie)
    guardar("empresas", empresas)
    guardar("paneles", paneles)
    guardar("dispersion", dispersion)
    guardar("residuos", residuos)
    guardar("coeficientes", coeficientes)
    guardar("tasas", tasas)
    guardar("tablas", {n: leer_tabla(n) for n in ["tabla1_descriptivos", "tabla2_por_anio", "tabla3_por_empresa",
                                                   "tabla4_regresion", "tabla5_hausman", "tabla6_diagnostico"]})
    guardar("posteres", leer_posteres())
    guardar("hashes", leer_hashes())


if __name__ == "__main__":
    main()
