# =============================================================================
# generar_manifest.py — Índice de archivos de entrega/ para los exploradores de carpetas
# Estudiante: Noemi Julia Rodrigo Quinto (2024200521A) · Finanzas I · UNCP
#
# Recorre entrega/ y escribe manifest.json en la raíz del proyecto web con un árbol de carpetas
# y archivos (ruta, tamaño y tipo). Las páginas desarrollo.html y codigo.html lo leen para
# mostrar el explorador. Excluye .venv, archivos que empiezan con ~$ y carpetas "respaldos".
#
# Uso (desde la carpeta del proyecto web):  python scripts/generar_manifest.py
# Solo usa la biblioteca estándar de Python.
# =============================================================================
import json
from datetime import datetime
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
ENTREGA = RAIZ / "entrega"
EXCLUIR_CARPETAS = {".venv", "venv", "__pycache__", "respaldos", ".git"}

TIPOS = {
    ".tex": "latex", ".bib": "latex", ".py": "python", ".md": "markdown", ".txt": "texto", ".csv": "csv",
    ".json": "json", ".pdf": "pdf", ".png": "imagen", ".jpg": "imagen", ".jpeg": "imagen", ".xlsx": "excel",
    ".gz": "comprimido", ".html": "html", ".gitignore": "texto", ".gitattributes": "texto", ".example": "texto",
    ".gitkeep": "texto",
}


def tipo(archivo):
    nombre = archivo.name
    if nombre.startswith(".") and nombre.count(".") == 1:
        return TIPOS.get(nombre, "texto")
    return TIPOS.get(archivo.suffix.lower(), "otro")


def nodo(carpeta):
    hijos = []
    for p in sorted(carpeta.iterdir(), key=lambda x: (x.is_file(), x.name.lower())):
        if p.name.startswith("~$"):
            continue
        if p.is_dir():
            if p.name in EXCLUIR_CARPETAS:
                continue
            hijos.append(nodo(p))
        else:
            hijos.append({"nombre": p.name, "ruta": p.relative_to(RAIZ).as_posix(), "bytes": p.stat().st_size,
                          "tipo": tipo(p)})
    return {"nombre": carpeta.name, "ruta": carpeta.relative_to(RAIZ).as_posix(), "carpeta": True, "hijos": hijos}


def contar(n):
    if not n.get("carpeta"):
        return 1, n["bytes"]
    total = [contar(h) for h in n["hijos"]]
    return sum(t[0] for t in total), sum(t[1] for t in total)


def main():
    arbol = nodo(ENTREGA)
    archivos, bytes_ = contar(arbol)
    manifest = {"generado": datetime.now().strftime("%Y-%m-%d %H:%M"), "archivos": archivos, "bytes": bytes_,
                "arbol": arbol}
    destino = RAIZ / "manifest.json"
    destino.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"manifest.json: {archivos} archivos, {bytes_ / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
