"""Prueba de estilos de foto: 4 fotos x (original + A/B/C/D) → capturas/estilos/ (no se sube).

Uso:  .venv/bin/python scripts/prueba-estilos.py
      (una vez: uv venv -p 3.12 .venv && uv pip install -p .venv/bin/python "rembg[cpu]" pillow numpy)
Luego: npm run servir -- --estilos   y abrir /estilos/ en el móvil.

A  Limpia y luminosa: balance de blancos, más luz, sombras abiertas, color vivo natural, más nitidez.
B  Cálida de cafetería: tono cálido, contraste suave, viñeta ligera, fondo desenfocado y algo oscurecido.
C  Fondo uniforme: recorte con rembg sobre el color crema de la carta, con sombra suave.
D  Fondo de madera común: recorte con rembg sobre la mesa clara de la cafetería, con sombra de contacto.
El recorte y la foto de partida salen de scripts/fotos-seleccion.json (mismo encuadre que la carta).
"""
import json
import re
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from rembg import new_session, remove

RAIZ = Path(__file__).resolve().parent.parent
ORIG = RAIZ / "fotos-originales"
SALIDA = RAIZ / "capturas" / "estilos"
LADO = 1200

FOTOS = [  # (id en fotos-seleccion.json, nombre, tipo, modelo de rembg que mejor recorta esa foto)
    ("brunch-jana", "Brunch Jana", "plato desde arriba", "isnet-general-use"),
    ("bowl-jana", "Bowl Jana", "cuenco", "u2net"),               # birefnet pierde el plato
    ("te-vaso", "Té marroquí", "bebida (cristal)", "birefnet-general"),
    ("bizcocho-chocolate", "Bizcocho de chocolate", "dulce", "birefnet-general"),  # isnet/u2net mezclan tabla y mesa; birefnet saca solo las porciones
]
ESTILOS = [
    ("original", "Original", "Solo recorte, sin tocar el color."),
    ("A", "A · Limpia y luminosa", "Más luz, blancos limpios, color vivo natural, más nitidez."),
    ("B", "B · Cálida de cafetería", "Tono cálido, contraste suave, viñeta y fondo desenfocado."),
    ("C", "C · Fondo uniforme", "Sin fondo, sobre el crema de la carta con sombra suave."),
    ("D", "D · Madera común", "Sin fondo, sobre la misma mesa clara con sombra realista."),
]


def color_css(nombre):
    css = (RAIZ / "css/styles.css").read_text()
    m = re.search(r"--%s:\s*#([0-9a-fA-F]{6})" % nombre, css)
    return tuple(int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4))


def recorte(cfg):
    img = ImageOps.exif_transpose(Image.open(ORIG / cfg["origen"])).convert("RGB")
    if cfg.get("giro"):
        img = img.rotate(-cfg["giro"], expand=True)  # sharp gira en sentido horario
    w, h = img.size
    lado = round(min(w, h) * cfg.get("lado", 1))
    x = min(max(0, round(w * cfg["cx"] - lado / 2)), w - lado)
    y = min(max(0, round(h * cfg["cy"] - lado / 2)), h - lado)
    return img.crop((x, y, x + lado, y + lado)).resize((LADO, LADO), Image.LANCZOS)


# ---------- utilidades de color (arrays float 0-1) ----------
def a_np(img):
    return np.asarray(img).astype(np.float32) / 255


def a_img(arr):
    return Image.fromarray((np.clip(arr, 0, 1) * 255 + 0.5).astype(np.uint8))


def balance_blancos(arr, fuerza=0.6):
    """Gray world sobre los tonos claros (platos, tazas, paredes), a medias para no enfriar la comida."""
    lum = arr.mean(axis=2)
    claros = arr[lum > np.percentile(lum, 85)]
    medias = claros.mean(axis=0)
    gan = medias.mean() / medias
    gan = 1 + (gan - 1) * fuerza
    return arr * gan


def curva(arr, sombras=0.0, contraste=0.0, gamma=1.0):
    out = np.power(np.clip(arr, 0, 1), gamma)
    out = out + sombras * (1 - out) * np.power(1 - out, 3)        # abre sombras
    out = 0.5 + (out - 0.5) * (1 + contraste)                      # contraste lineal alrededor del gris
    return out


def saturacion(arr, f):
    gris = arr.mean(axis=2, keepdims=True)
    return gris + (arr - gris) * f


def vineta(arr, fuerza):
    h, w = arr.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / np.sqrt(2)
    return arr * (1 - fuerza * np.clip(r, 0, 1) ** 2)[..., None]


# ---------- estilos ----------
def estilo_a(img):
    arr = balance_blancos(a_np(img), 0.6)
    arr = curva(arr, sombras=0.25, contraste=0.04, gamma=0.88)
    arr = saturacion(arr, 1.10)
    return a_img(arr).filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))


def estilo_b(img, mascara):
    arr = a_np(img)
    arr = arr * np.array([1.05, 1.0, 0.90])                         # cálido
    arr = curva(arr, sombras=0.10, contraste=-0.08, gamma=0.97)     # contraste suave
    base = a_img(arr)
    # Desenfoque solo del fondo (convolución normalizada): el plato no se "derrama" y no deja halo.
    fuera = 1 - np.asarray(mascara.filter(ImageFilter.MaxFilter(9))).astype(np.float32)[..., None] / 255
    num = a_np(a_img(a_np(base) * fuera).filter(ImageFilter.GaussianBlur(12)))
    den = a_np(a_img(np.repeat(fuera, 3, axis=2)).filter(ImageFilter.GaussianBlur(12)))
    fondo = a_img(num / np.maximum(den, 1e-3) * 0.88)               # fondo desenfocado y algo más oscuro
    m = mascara.filter(ImageFilter.GaussianBlur(3))
    mezcla = Image.composite(base, fondo, m)
    return a_img(vineta(a_np(mezcla), 0.35))


def sombra(alfa, desenfoque, opacidad, desplazamiento):
    a = np.asarray(alfa.filter(ImageFilter.GaussianBlur(desenfoque))).astype(np.float32) / 255
    a = np.roll(a, desplazamiento, axis=0)
    return a * opacidad


def componer(recortado, fondo_rgb, sombras):
    """recortado: RGBA a LADO; fondo_rgb: array; sombras: lista de (desenfoque, opacidad, desplazamiento)."""
    arr = fondo_rgb.copy()
    alfa = recortado.getchannel("A")
    for d, o, dy in sombras:
        s = sombra(alfa, d, o, dy)[..., None]
        arr = arr * (1 - s) + arr * 0.35 * s                         # sombra = fondo oscurecido, no gris
    sujeto = a_np(recortado.convert("RGB"))
    a = (np.asarray(alfa).astype(np.float32) / 255)[..., None]
    return a_img(sujeto * a + arr * (1 - a))


def centrar(rgba, escala=0.86):
    """Encaja el sujeto recortado al 86 % del lienzo, centrado."""
    caja = rgba.getbbox()
    s = rgba.crop(caja)
    f = escala * LADO / max(s.size)
    s = s.resize((round(s.width * f), round(s.height * f)), Image.LANCZOS)
    lienzo = Image.new("RGBA", (LADO, LADO), (0, 0, 0, 0))
    lienzo.paste(s, ((LADO - s.width) // 2, (LADO - s.height) // 2), s)
    return lienzo


def textura_madera():
    """Mesa real de la cafetería: franja limpia de la foto cenital del roll, estirada a lo largo de la veta."""
    img = ImageOps.exif_transpose(Image.open(ORIG / "roll-de-nutella-o-pistacho_cenital_2.jpg")).convert("RGB")
    franja = img.crop((0, 0, img.width, round(img.height * 0.24)))
    madera = franja.resize((LADO, LADO), Image.LANCZOS)              # la veta es vertical: estirar no se nota
    return curva(a_np(madera), gamma=0.92)                            # color real de la mesa, algo más clara


def main():
    seleccion = json.loads((RAIZ / "scripts/fotos-seleccion.json").read_text())["fotos"]
    SALIDA.joinpath("img").mkdir(parents=True, exist_ok=True)
    sesiones = {}
    crema = np.ones((LADO, LADO, 3), np.float32) * (np.array(color_css("crema"), np.float32) / 255)
    madera = textura_madera()
    for id_, nombre, _, modelo in FOTOS:
        img = recortado = None
        img = recorte(seleccion[id_])
        sesion = sesiones.setdefault(modelo, new_session(modelo))
        recortado = remove(img, session=sesion, post_process_mask=True)   # RGBA
        mascara = recortado.getchannel("A")
        limpio = estilo_a(img)
        sujeto_limpio = Image.merge("RGBA", (*limpio.split(), mascara))
        versiones = {
            "original": img,
            "A": limpio,
            "B": estilo_b(img, mascara),
            "C": componer(centrar(sujeto_limpio), crema, [(28, 0.35, 14), (6, 0.25, 4)]),
            "D": componer(centrar(sujeto_limpio), madera, [(22, 0.45, 18), (5, 0.45, 5)]),
        }
        for clave, v in versiones.items():
            v.convert("RGB").save(SALIDA / "img" / f"{id_}-{clave}.jpg", quality=86, optimize=True)
        mascara.save(SALIDA / "img" / f"{id_}-mascara.png")
        print("✓", nombre)
    pagina()


def pagina():
    filas = []
    for id_, nombre, tipo, _ in FOTOS:
        celdas = "".join(
            f'<figure><a href="img/{id_}-{c}.jpg"><img src="img/{id_}-{c}.jpg" alt="{nombre}, {t}" loading="lazy" width="1200" height="1200"></a>'
            f"<figcaption><b>{t}</b></figcaption></figure>" for c, t, _ in ESTILOS)
        filas.append(f'<section><h2>{nombre} <small>{tipo}</small></h2><div class="fila">{celdas}</div></section>')
    leyenda = "".join(f"<li><b>{t}</b>: {d}</li>" for _, t, d in ESTILOS)
    (SALIDA / "index.html").write_text(f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Prueba de estilos de foto · Jana</title>
<style>
body{{margin:0;font:16px/1.45 system-ui,sans-serif;background:#f4ebe1;color:#22150c}}
main{{max-width:1600px;margin:0 auto;padding:16px}}
h1{{font-size:1.5rem;margin:.5rem 0}} h2{{font-size:1.15rem;margin:1.5rem 0 .5rem}} h2 small{{font-weight:400;color:#6b5443}}
ul{{padding-left:1.2rem;margin:.25rem 0 1rem}} li{{margin:.2rem 0}}
.fila{{display:grid;grid-auto-flow:column;grid-auto-columns:78%;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px}}
figure{{margin:0;scroll-snap-align:start}} img{{width:100%;height:auto;display:block;border-radius:10px;background:#fff}}
figcaption{{font-size:.9rem;margin-top:.3rem}}
@media (min-width:900px){{.fila{{grid-auto-flow:row;grid-template-columns:repeat(5,minmax(0,1fr));overflow:visible}}}}
</style></head><body><main>
<h1>Prueba de estilos de foto</h1>
<p>Misma foto y mismo encuadre que la carta. En el móvil, desliza cada fila a los lados; toca una foto para verla grande.</p>
<p><a href="mezcla/">→ Prueba de mezcla (platos D + bebidas A cálida)</a></p>
<ul>{leyenda}</ul>
{''.join(filas)}
</main></body></html>
""")


if __name__ == "__main__":
    main()
