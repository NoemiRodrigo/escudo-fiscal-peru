# =============================================================================
# generar_imagenes.py — Portadas, miniaturas, diagrama de flujo y logos para la web
# Estudiante: Noemi Julia Rodrigo Quinto (2024200521A) · Finanzas I · UNCP
#
# Lee los PDF y PNG de la entrega (sin modificarlos) y escribe imágenes WebP/SVG en assets/img/.
# Uso (desde la carpeta del proyecto web):  python scripts/generar_imagenes.py
# Requiere: Pillow y Poppler (pdftoppm y pdftocairo en el PATH).
#   En Windows, Poppler se instala, por ejemplo, con:  conda install -c conda-forge poppler
# =============================================================================
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
ENTREGA = RAIZ / "entrega"
PRODUCTOS = ENTREGA / "1_PRODUCTOS_NOEMI_JULIA_RODRIGO_QUINTO"
DESARROLLO = ENTREGA / "2_DESARROLLO_NOEMI_JULIA_RODRIGO_QUINTO"
SALIDAS = ENTREGA / "3_BASE_DATOS_CODIGO_NOEMI_JULIA_RODRIGO_QUINTO" / "salidas"
DESTINO = RAIZ / "assets" / "img"


def pagina_a_webp(pdf, destino, ancho, pagina=1, calidad=82):
    # Rasteriza una página del PDF a PNG temporal y la guarda como WebP con el ancho indicado
    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp) / "p"
        subprocess.run(["pdftoppm", "-png", "-r", "150", "-f", str(pagina), "-l", str(pagina), "-singlefile",
                        str(pdf), str(base)], check=True)
        im = Image.open(f"{base}.png").convert("RGB")
    alto = round(im.height * ancho / im.width)
    im.resize((ancho, alto), Image.LANCZOS).save(destino, "WEBP", quality=calidad, method=6)
    return ancho, alto


def png_a_webp(origen, destino, ancho=None, calidad=85):
    im = Image.open(origen).convert("RGB")
    if ancho and im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(destino, "WEBP", quality=calidad, method=6)
    return im.size


def logo_transparente(origen, destino, ancho):
    # El fondo blanco del logo se vuelve transparente rellenando desde las cuatro esquinas,
    # así el logo se ve bien sobre el fondo oscuro sin tocar el blanco interior del escudo
    from PIL import ImageDraw
    im = Image.open(origen).convert("RGBA")
    im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    for esquina in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]:
        ImageDraw.floodfill(im, esquina, (255, 255, 255, 0), thresh=40)
    im = im.crop(im.getbbox())
    im.save(destino, "WEBP", quality=90, method=6, lossless=False)
    return im.size


def main():
    for sub in ["portadas", "posteres", "figuras", "logos"]:
        (DESTINO / sub).mkdir(parents=True, exist_ok=True)

    # Portadas de los tres productos
    productos = {
        "articulo": PRODUCTOS / "01_Articulo" / "Articulo_RODRIGO_QUINTO_NOEMI.pdf",
        "beamer": PRODUCTOS / "02_Beamer" / "Beamer_RODRIGO_QUINTO_NOEMI.pdf",
        "poster": PRODUCTOS / "03_Poster_del_articulo" / "Poster_articulo_RODRIGO_QUINTO_NOEMI.pdf",
    }
    for nombre, pdf in productos.items():
        print(nombre, pagina_a_webp(pdf, DESTINO / "portadas" / f"{nombre}.webp", 900))
    # Diapositivas 2 y 3 del Beamer para la tarjeta de Productos
    for n in (2, 3):
        pagina_a_webp(productos["beamer"], DESTINO / "portadas" / f"beamer_{n}.webp", 900, pagina=n)

    # Miniaturas de los 20 pósteres en español
    for pdf in sorted((PRODUCTOS / "04_Posteres_en_espanol").glob("Poster_*.pdf")):
        num = pdf.stem.split("_")[1]
        pagina_a_webp(pdf, DESTINO / "posteres" / f"poster_{num}.webp", 560, calidad=78)
    print("pósteres:", len(list((DESTINO / "posteres").glob("*.webp"))))

    # Figuras del artículo (PNG de salidas)
    for png in sorted(SALIDAS.glob("figura*.png")):
        print(png.name, png_a_webp(png, DESTINO / "figuras" / f"{png.stem}.webp", 1600))

    # Diagrama de flujo (PDF vectorial generado con TikZ) a SVG
    flujo = DESARROLLO / "01_Template_articulo" / "figuras" / "flujo_datos.pdf"
    subprocess.run(["pdftocairo", "-svg", str(flujo), str(DESTINO / "figuras" / "flujo_datos.svg")], check=True)
    pagina_a_webp(flujo, DESTINO / "figuras" / "flujo_datos.webp", 1600, calidad=90)

    # Logos institucionales (versión PNG de la plantilla del artículo, la de mayor resolución)
    logos = DESARROLLO / "01_Template_articulo" / "logos"
    for png in logos.glob("logo_*.png"):
        logo_transparente(png, DESTINO / "logos" / f"{png.stem}.webp", 400)

    # Imagen para compartir el enlace (Open Graph): portada del artículo
    im = Image.open(DESTINO / "portadas" / "articulo.webp")
    lienzo = Image.new("RGB", (1200, 630), (19, 31, 36))
    alto = 590
    portada = im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)
    lienzo.paste(portada, (1200 - portada.width - 60, 20))
    lienzo.save(DESTINO / "compartir.jpg", "JPEG", quality=85)


if __name__ == "__main__":
    main()
