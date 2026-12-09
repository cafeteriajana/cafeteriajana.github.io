"""Prueba de MEZCLA: platos sólidos con D mejorado + bebidas de cristal con A cálida → capturas/estilos/ (no se sube).

Uso:  .venv/bin/python scripts/prueba-mezcla.py      (entorno: ver scripts/prueba-estilos.py)
Luego: npm run servir -- --estilos  →  /estilos/mezcla/ (comparación) y /estilos/carta/desayunos.html (vista de ficha).

Un solo tono para todas ("cálida"): neutraliza los blancos de cada foto y luego aplica la misma curva y el mismo
calor, así platos y bebidas parecen de la misma sesión.
  D  Platos y dulces: recorte con rembg (modelo elegido a mano por foto, máscara limpiada) sobre la mesa real de la
     cafetería igualada al color medio de la madera de las fotos originales, con sombra de contacto + sombra ambiente.
  A cálida  Bebidas y tazas de cristal: sin recortar, solo el tono común.
No cambia la carta: la vista de ficha es una copia en capturas/estilos/carta/ con los datos cambiados solo ahí.
"""
import importlib.util
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter
from rembg import new_session, remove
from scipy import ndimage
from skimage.morphology import convex_hull_image

_spec = importlib.util.spec_from_file_location("pe", Path(__file__).with_name("prueba-estilos.py"))
pe = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pe)
from_np, to_np = pe.a_img, pe.a_np

RAIZ, LADO = pe.RAIZ, pe.LADO
SALIDA = RAIZ / "capturas" / "estilos" / "mezcla"
CARTA = RAIZ / "capturas" / "estilos" / "carta"

# Platos sólidos que sirven para D: modelo de rembg y retoque de máscara elegidos mirando las máscaras una a una.
#   casco: rellena cada pieza hasta su contorno convexo (platos y tablas redondos u ovalados; arregla mellas).
#   blanco: añade el plato blanco que rembg no ve sobre la mesa clara.
PLATOS_D = {
    "ftor": {"modelo": "birefnet-general"},                                   # tabla en forma de riñón: sin casco
    "brunch-jana": {"modelo": "isnet-general-use", "casco": True},             # birefnet pierde tabla y plato
    "bowl-jana": {"modelo": "u2net", "casco": True},                           # casco arregla la mella junto al zumo
    "mini-pizzas": {"modelo": "birefnet-general", "blanco": True, "casco": True},  # ningún modelo ve el plato blanco
    "bocadillo": {"modelo": "birefnet-general", "blanco": True, "casco": True},  # birefnet solo ve parte del plato
    "bizcocho-chocolate": {"modelo": "birefnet-general"},                      # solo las porciones (la tabla se confunde con la mesa)
    "magdalenas-integrales": {"modelo": "birefnet-general"},                   # solo las magdalenas (la bandeja sale cortada)
}
# Platos con el plato o la bandeja cortados por el borde de la foto: no sirven para D, hay que repetirlos.
NO_D = {
    "desayuno-beldi": "la tabla y el cazo se salen por la izquierda y por arriba",
    "magdalenas": "la bandeja es más larga que la foto: las magdalenas de los lados quedan cortadas",
    "roll-nutella-pistacho": "el plato cuadrado se sale por los dos lados",
    "bikini": "el plato negro se sale por la derecha y por abajo",
    "pastela-brewat": "el plato negro se sale por la izquierda (y faltan los brewat)",
}
BEBIDAS = ["te-vaso", "zumo-naranja", "cafe-con-leche", "batido-fruta-dragon", "batido-proteinas-chocolate", "zah-zah"]
# Los 8 que se ven juntos, intercalados como saldrían en la carta.
MEZCLA = ["brunch-jana", "te-vaso", "ftor", "zumo-naranja", "bizcocho-chocolate", "cafe-con-leche", "mini-pizzas", "bocadillo"]

CALOR = np.array([1.035, 1.0, 0.94], np.float32)   # mismo calor para todo


# ---------- tono común ----------
def ganancia(arr, zona=None, fuerza=0.7):
    """Gray world sobre los claros de la zona (plato, taza, pared): todas parten del mismo blanco."""
    lum = arr.mean(axis=2)
    sel = lum > np.percentile(lum[zona] if zona is not None else lum, 85)
    if zona is not None:
        sel &= zona
    medias = arr[sel].mean(axis=0)
    return 1 + (medias.mean() / medias - 1) * fuerza


def tono(arr):
    arr = pe.curva(arr, sombras=0.18, contraste=0.05, gamma=0.9)
    arr = pe.saturacion(arr * CALOR, 1.06)
    return arr


def enfocar(img):
    return img.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


# ---------- máscaras ----------
def mascara_blanco(img):
    """Plato blanco sobre madera clara: claro y casi sin saturación; la pieza más grande, con huecos rellenos."""
    a = to_np(img)
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1e-3)
    m = (mx > 0.62) & (sat < 0.22)                            # madera: saturación 0,28-0,45; plato: 0,07-0,19
    m = ndimage.binary_opening(m, iterations=3)
    etiquetas, n = ndimage.label(m)
    if n == 0:
        return m
    tam = ndimage.sum(m, etiquetas, range(1, n + 1))
    return ndimage.binary_fill_holes(etiquetas == (np.argmax(tam) + 1))


def limpiar(m, casco=False, extra=None):
    """Máscara dura limpia: sin motas, sin agujeros, cada pieza con su contorno convexo si casco; borde suave de 1 px."""
    m = np.asarray(m) > 128
    if extra is not None:
        m |= extra
    m = ndimage.binary_closing(m, iterations=4)
    etiquetas, n = ndimage.label(m)
    tam = ndimage.sum(m, etiquetas, range(1, n + 1))
    piezas = [etiquetas == (i + 1) for i in range(n) if tam[i] > m.size * 0.004]
    out = np.zeros_like(m)
    for p in piezas:
        out |= convex_hull_image(p) if casco else ndimage.binary_fill_holes(p)
    out = ndimage.binary_erosion(out, iterations=2)            # quita el filo de mesa que se cuela en el borde
    return Image.fromarray((out * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))


# ---------- madera y sombras ----------
def color_madera(fotos):
    """Color medio de la mesa en las fotos originales (fuera de la máscara, lejos del plato)."""
    medias = []
    for img, m in fotos:
        fuera = np.asarray(m.filter(ImageFilter.MaxFilter(41))) < 10
        if fuera.mean() > 0.05:
            medias.append(np.median(to_np(img)[fuera], axis=0))
    return np.median(np.array(medias), axis=0)


def madera_igualada(ref):
    """Mesa real cuyo color, DESPUÉS del tono común, es el medio de la madera de las originales."""
    base = pe.textura_madera()
    for _ in range(3):                                            # el tono no es lineal: se ajusta en 3 pasadas
        base = np.clip(base * (ref / tono(base).reshape(-1, 3).mean(axis=0)), 0, 1)
    return base


def desplazar(a, dy, dx):
    return np.roll(np.roll(a, dy, axis=0), dx, axis=1)


def sombras(alfa):
    """Luz de arriba a la izquierda: sombra de contacto oscura y pegada + media + ambiente amplia y suave."""
    a = np.asarray(alfa.filter(ImageFilter.MaxFilter(5))).astype(np.float32) / 255
    total = np.zeros_like(a)
    for blur, op, dy, dx in [(3, 0.75, 3, 2), (12, 0.45, 10, 6), (40, 0.30, 26, 14)]:
        s = np.asarray(from_np(a[..., None].repeat(3, 2)).filter(ImageFilter.GaussianBlur(blur)))[..., 0] / 255
        total = 1 - (1 - total) * (1 - desplazar(s, dy, dx) * op)
    return total


def componer_d(img, mascara, madera):
    """img y madera en crudo; el tono común se aplica después a todo junto."""
    rgba = Image.merge("RGBA", (*img.split(), mascara))
    centrado = pe.centrar(rgba)
    alfa = centrado.getchannel("A")
    s = sombras(alfa)[..., None]
    fondo = madera * (1 - s * 0.62)                               # sombra = madera oscurecida, no gris
    a = (np.asarray(alfa).astype(np.float32) / 255)[..., None]
    return to_np(centrado.convert("RGB")) * a + fondo * (1 - a), a


# ---------- salida ----------
def guardar(img, id_, clave):
    img.save(SALIDA / "img" / f"{id_}-{clave}.jpg", quality=86, optimize=True)


def webp_carta(img, id_):
    for lado in (1200, 600):
        img.resize((lado, lado), Image.LANCZOS).save(CARTA / "img" / "platos" / f"{id_}-{lado}.webp", quality=80, method=6)


def copiar_carta(procesados):
    """Copia de la carta en capturas/estilos/carta/ con las fotos de la mezcla. La de verdad no se toca."""
    if CARTA.exists():
        shutil.rmtree(CARTA)
    for d in ("css", "js", "data", "img"):
        shutil.copytree(RAIZ / d, CARTA / d)
    for f in RAIZ.glob("*.html"):
        if f.name != "fotos.html":
            shutil.copy(f, CARTA / f.name)
    # Desayunos pasa a mostrar los 8 de la mezcla; cada sección abre con una foto procesada para que el inicio también se vea mezclado.
    with open(CARTA / "data" / "carta.js", "a") as f:
        f.write(f"""
/* Solo en esta copia de prueba (capturas/estilos/carta/): mezcla de estilos. */
(function () {{
  var todos = {{}};
  CARTA.secciones.forEach(function (s) {{ s.platos.forEach(function (p) {{ todos[p.id] = p; }}); }});
  var procesados = {json.dumps(sorted(procesados))};
  var mezcla = {json.dumps(MEZCLA)};
  CARTA.secciones[0].platos = mezcla.map(function (id) {{ return Object.assign({{}}, todos[id], {{ webp: true }}); }});
  CARTA.secciones.slice(1).forEach(function (s) {{
    var i = s.platos.findIndex(function (p) {{ return procesados.indexOf(p.id) >= 0; }});
    if (i > 0) s.platos.unshift(s.platos.splice(i, 1)[0]);
  }});
}})();
""")


def main():
    sel = json.loads((RAIZ / "scripts/fotos-seleccion.json").read_text())["fotos"]
    (SALIDA / "img").mkdir(parents=True, exist_ok=True)
    sesiones = {}
    crudos = {}
    for id_, cfg in PLATOS_D.items():
        img = pe.recorte(sel[id_])
        s = sesiones.setdefault(cfg["modelo"], new_session(cfg["modelo"]))
        m = remove(img, session=s, only_mask=True, post_process_mask=True)
        extra = mascara_blanco(img) if cfg.get("blanco") else None
        crudos[id_] = (img, limpiar(m, cfg.get("casco"), extra))
    ref = color_madera(crudos.values())
    madera = madera_igualada(ref)
    print("madera de las originales (RGB):", (ref * 255).round().astype(int).tolist())

    finales = {}
    for id_, (img, m) in crudos.items():
        arr, a = componer_d(img, m, madera)
        gan = ganancia(arr, a[..., 0] > 0.5)                      # blancos del plato, no de la mesa
        arr = arr * (1 + (gan - 1) * a)                           # solo al sujeto, en proporción al alfa
        finales[id_] = enfocar(from_np(tono(arr)))
        guardar(img, id_, "original")
        guardar(finales[id_], id_, "D")
        m.save(SALIDA / "img" / f"{id_}-mascara.png")
        print("✓ D", id_)
    for id_ in BEBIDAS:
        img = pe.recorte(sel[id_])
        finales[id_] = enfocar(from_np(tono(to_np(img) * ganancia(to_np(img), fuerza=0.6))))
        guardar(img, id_, "original")
        guardar(finales[id_], id_, "A")
        print("✓ A", id_)
    for id_ in NO_D:
        guardar(pe.recorte(sel[id_]), id_, "original")

    copiar_carta(finales.keys())
    for id_, img in finales.items():
        webp_carta(img, id_)
    pagina()


def pagina():
    from_carta = {}
    import subprocess
    out = subprocess.run(["node", "--input-type=module", "-e",
                          'import {cargar} from "./scripts/cargar-carta.mjs"; const C=cargar().CARTA; const o={};'
                          'C.secciones.forEach(s=>s.platos.forEach(p=>o[p.id]=p.nombre)); console.log(JSON.stringify(o))'],
                         cwd=RAIZ, capture_output=True, text=True, check=True)
    from_carta = json.loads(out.stdout)
    nombre = lambda i: from_carta.get(i, "Bowl Jana")

    def tipo(i):
        return "D" if i in PLATOS_D else "A"

    juntos = "".join(f'<figure><img src="img/{i}-{tipo(i)}.jpg" alt="{nombre(i)}" width="1200" height="1200">'
                     f'<figcaption>{nombre(i)} <small>{"plato · D" if tipo(i) == "D" else "bebida · A cálida"}</small></figcaption></figure>'
                     for i in MEZCLA)

    def par(i, clave, nota=""):
        return (f'<div class="par"><h3>{nombre(i)} <small>{nota}</small></h3><div class="dos">'
                f'<a href="img/{i}-original.jpg"><img src="img/{i}-original.jpg" alt="{nombre(i)}, original" loading="lazy" width="1200" height="1200"></a>'
                f'<a href="img/{i}-{clave}.jpg"><img src="img/{i}-{clave}.jpg" alt="{nombre(i)}, {clave}" loading="lazy" width="1200" height="1200"></a>'
                f"</div></div>")

    platos = "".join(par(i, "D") for i in PLATOS_D)
    bebidas = "".join(par(i, "A") for i in BEBIDAS)
    no_d = "".join(f'<li><a href="img/{i}-original.jpg">{nombre(i)}</a>: {motivo}</li>' for i, motivo in NO_D.items())
    (SALIDA / "index.html").write_text(f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Prueba de mezcla · Jana</title>
<style>
body{{margin:0;font:16px/1.45 system-ui,sans-serif;background:#fbf6ef;color:#22150c}}
main{{max-width:1100px;margin:0 auto;padding:16px}}
h1{{font-size:1.5rem;margin:.5rem 0}} h2{{font-size:1.2rem;margin:2rem 0 .6rem}} h3{{font-size:1rem;margin:1rem 0 .4rem}}
small{{font-weight:400;color:#6b5443}} a{{color:#22150c}}
.boton{{display:inline-block;background:#22150c;color:#fbf6ef;padding:.7rem 1rem;border-radius:12px;text-decoration:none;margin:.3rem 0}}
.juntos{{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}
.juntos figure{{margin:0}} .juntos figcaption{{font-size:.85rem;margin-top:.25rem;line-height:1.25}} .juntos small{{display:block}}
img{{width:100%;height:auto;display:block;border-radius:12px}}
.juntos img{{aspect-ratio:5/4;object-fit:cover}}
.dos{{display:grid;grid-template-columns:1fr 1fr;gap:8px}}
@media (min-width:800px){{.juntos{{grid-template-columns:repeat(4,minmax(0,1fr))}} .pares{{display:grid;grid-template-columns:1fr 1fr;gap:0 24px}}}}
</style></head><body><main>
<h1>Prueba de mezcla</h1>
<p>Platos y dulces con <b>D</b> (sin fondo, sobre la mesa de la cafetería) y bebidas con <b>A cálida</b> (sin recortar). Todas con el mismo tono.</p>
<p><a class="boton" href="../carta/desayunos.html">Vista de ficha: así en la carta →</a> <a class="boton" href="../carta/index.html">Inicio de la carta →</a></p>
<p><small>La vista de ficha es una copia de la carta solo para esta prueba: «Desayunos» muestra los 8 de abajo.</small></p>
<h2>Los 8 juntos, recortados como la ficha del móvil (5:4)</h2>
<div class="juntos">{juntos}</div>
<h2>Platos y dulces: original → D</h2><div class="pares">{platos}</div>
<h2>Bebidas: original → A cálida</h2><div class="pares">{bebidas}</div>
<h2>No sirven para D (plato cortado en la foto)</h2><ul>{no_d}</ul>
<p><a href="../">← Prueba de estilos A/B/C/D</a></p>
</main></body></html>
""")


if __name__ == "__main__":
    main()
