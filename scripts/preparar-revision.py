"""Prepara la revisión de fotos: todas las candidatas de cada producto con el estilo de la mezcla y centrado automático.

Uso:  .venv/bin/python scripts/preparar-revision.py            (todas; las máscaras se guardan y no se repiten)
      .venv/bin/python scripts/preparar-revision.py --solo ftor,bikini
Luego: npm run servir -- --estilos  →  /estilos/revision/

Para cada foto de fotos-originales/ cuyo prefijo coincide con la foto elegida de un producto (scripts/fotos-seleccion.json):
  1. Máscara del producto con rembg (modelo y retoques por producto, como en la prueba de mezcla).
  2. Estilo de la mezcla sobre la foto ENTERA (sin recortar): platos y dulces con D (fondo → mesa de la cafetería con
     sombra de contacto), bebidas con A cálida (sin recortar el fondo). Mismo tono común para todas.
  3. Centrado automático: cuadrado con el producto en el centro y un margen igual alrededor (MARGEN del lado). Si el
     producto toca el borde de la foto o no cabe con margen, se marca "no cabe" (el recorte nunca corta más de lo
     que ya corta la foto).
Salida (nada se sube):
  fotos-originales/estilo-mezcla/<foto>.jpg   foto entera con estilo, 2400 px de lado largo (la usa procesar-fotos --estilo mezcla)
  fotos-originales/centrado-auto.json          recorte automático de cada foto {x, y, zoom, cabe, motivo}
  capturas/estilos/revision/                   herramienta de revisión (index.html, revision.js, datos.js, img/)
"""
import importlib.util
import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))      # scripts/birefnet.py aunque se cargue desde otro sitio
import birefnet  # noqa: E402

_spec = importlib.util.spec_from_file_location("pm", Path(__file__).with_name("prueba-mezcla.py"))
pm = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pm)
pe = pm.pe

RAIZ = pe.RAIZ
ORIG = RAIZ / "fotos-originales"
ESTILO = ORIG / "estilo-mezcla"
MASCARAS = ESTILO / "mascaras"
AUTO = ORIG / "centrado-auto.json"
SELECCION = ORIG / "seleccion.json"
REVISION = RAIZ / "capturas" / "estilos" / "revision"

MARGEN = 0.09          # margen a cada lado, como fracción del lado del cuadrado (~8-10 %)
LARGO_ESTILO = 2400    # lado largo de la foto con estilo (a zoom 1 el cuadrado mide 1800 px: sobra para 1200)
LARGO_TRABAJO = 1600   # lado largo para calcular la máscara
LARGO_VISTA = 1400     # lado largo de la vista grande de la herramienta
MINI = 320             # miniatura (recorte automático)
REF_MADERA = np.array([195, 156, 116], np.float32) / 255   # color medio de la mesa en las originales (prueba de mezcla)

# Modelo y retoques de máscara de los platos que no estaban en la prueba de mezcla (mirando sus máscaras).
CONFIG_EXTRA = {
    "desayuno-beldi": {"modelo": "u2net"},
    "magdalenas": {"modelo": "birefnet-general"},
    "roll-nutella-pistacho": {"modelo": "birefnet-general", "blanco": True, "casco": True},
    "bikini": {"modelo": "birefnet-general"},          # el plato negro no lo ve ningún modelo
    "pastela-brewat": {"modelo": "birefnet-general"},
}
MODELO_BEBIDAS = "birefnet-general"                    # el que mejor siguió el vaso de té
# BiRefNet en local con PyTorch (scripts/birefnet.py) en vez de su versión ONNX dentro de rembg: mismas máscaras
# (comparadas en los 7 platos D el 2026-12-10). rembg solo queda donde gana: isnet en Brunch Jana y u2net en Bowl Jana
# (BiRefNet pierde la tabla y el plato blanco).
NATIVO = {"birefnet-general": "birefnet"}
RETOCADAS = ORIG / "retocadas"                         # fotos con fondo retocado a mano en IOPaint (mismo nombre)
AMPLIADAS = ORIG / "ampliadas"                         # mesa ampliada con LaMa (scripts/ampliar-mesa.py): <foto>.ampliada.jpg


def nombres_carta():
    out = subprocess.run(["node", "--input-type=module", "-e",
                          'import {cargar} from "./scripts/cargar-carta.mjs"; const o={};'
                          'cargar().CARTA.secciones.forEach(s=>s.platos.forEach(p=>o[p.id]=p.nombre)); console.log(JSON.stringify(o))'],
                         cwd=RAIZ, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def abrir(archivo, giro=0):
    """La retocada en IOPaint si existe (fotos-originales/retocadas/<archivo>); si no, la original.
    Las ampliadas (<foto>.ampliada.jpg) están en fotos-originales/ampliadas/ y ya vienen giradas."""
    if ".ampliada." in archivo:
        ruta, giro = AMPLIADAS / archivo, 0
    else:
        ruta = RETOCADAS / archivo if (RETOCADAS / archivo).exists() else ORIG / archivo
    img = ImageOps.exif_transpose(Image.open(ruta)).convert("RGB")
    if giro:
        img = img.rotate(-giro, expand=True)                          # sharp gira en sentido horario
    return img


def a_largo(img, largo):
    f = largo / max(img.size)
    return img.resize((round(img.width * f), round(img.height * f)), Image.LANCZOS)


def mascara(archivo, giro, trabajo, cfg, sesiones):
    """Máscara limpia al tamaño de trabajo; la de rembg se guarda para no repetirla."""
    modelo = NATIVO.get(cfg["modelo"], cfg["modelo"])
    retocada = "-r" if (RETOCADAS / archivo).exists() else ""
    cache = MASCARAS / f"{Path(archivo).stem}{retocada}-g{giro}-{modelo}.png"
    if cache.exists():
        bruta = Image.open(cache)
    elif modelo in birefnet.MODELOS:
        bruta = birefnet.mascara(trabajo, modelo)
        bruta.save(cache)
    else:
        from rembg import new_session, remove
        s = sesiones.setdefault(modelo, new_session(modelo))
        bruta = remove(trabajo, session=s, only_mask=True, post_process_mask=True)
        bruta.save(cache)
    extra = pm.mascara_blanco(trabajo) if cfg.get("blanco") else None
    return pm.limpiar(bruta, cfg.get("casco"), extra)


def centrado_auto(m):
    """Cuadrado con el producto centrado y MARGEN alrededor. Devuelve fracciones del ancho/alto y zoom (1 = lado corto)."""
    a = np.asarray(m) > 128
    h, w = a.shape
    filas, cols = np.where(a.any(axis=1))[0], np.where(a.any(axis=0))[0]
    if not len(filas):
        return {"x": 0.5, "y": 0.5, "zoom": 1, "cabe": False, "motivo": "no se encuentra el producto"}
    y0, y1, x0, x1 = filas[0], filas[-1] + 1, cols[0], cols[-1] + 1
    corto = min(w, h)
    borde = round(corto * 0.006)
    toca = x0 <= borde or y0 <= borde or x1 >= w - borde or y1 >= h - borde
    lado = max(x1 - x0, y1 - y0) / (1 - 2 * MARGEN)
    motivo = "el producto sale cortado en la foto" if toca else ""
    margen = MARGEN
    if lado > corto:                                              # entero, pero con menos margen
        margen = max(0.0, (1 - max(x1 - x0, y1 - y0) / corto) / 2)
        lado = corto
    cx = min(max((x0 + x1) / 2, lado / 2), w - lado / 2)
    cy = min(max((y0 + y1) / 2, lado / 2), h - lado / 2)
    if not motivo and (x0 < cx - lado / 2 or x1 > cx + lado / 2 or y0 < cy - lado / 2 or y1 > cy + lado / 2):
        motivo = "no cabe entero en el cuadrado"
    return {"x": round(cx / w, 4), "y": round(cy / h, 4), "zoom": round(corto / lado, 4), "cabe": not motivo, "motivo": motivo,
            "margen": round(float(margen), 3)}


def madera(w, h):
    """Mesa real a (w, h), igualada para que tras el tono común tenga el color medio de la madera de las originales."""
    img = ImageOps.exif_transpose(Image.open(ORIG / "roll-de-nutella-o-pistacho_cenital_2.jpg")).convert("RGB")
    franja = img.crop((0, 0, img.width, round(img.height * 0.24)))
    base = pe.curva(pe.a_np(franja.resize((w, h), Image.LANCZOS)), gamma=0.92)
    for _ in range(3):
        base = np.clip(base * (REF_MADERA / pm.tono(base).reshape(-1, 3).mean(axis=0)), 0, 1)
    return base


def sombras(alfa, escala):
    """Como en la mezcla (contacto + media + ambiente, luz de arriba a la izquierda), escaladas al tamaño de la foto."""
    a = np.asarray(alfa.filter(ImageFilter.MaxFilter(5))).astype(np.float32) / 255
    total = np.zeros_like(a)
    for blur, op, dy, dx in [(3, 0.75, 3, 2), (12, 0.45, 10, 6), (40, 0.30, 26, 14)]:
        s = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur * escala))).astype(np.float32) / 255
        total = 1 - (1 - total) * (1 - pm.desplazar(s, round(dy * escala), round(dx * escala)) * op)
    return total


def estilo_d(img, m):
    w, h = img.size
    alfa = m.resize((w, h), Image.BILINEAR)
    s = sombras(alfa, min(w, h) / 1200)[..., None]
    fondo = madera(w, h) * (1 - s * 0.62)
    a = (np.asarray(alfa).astype(np.float32) / 255)[..., None]
    arr = pe.a_np(img) * a + fondo * (1 - a)
    gan = pm.ganancia(arr, a[..., 0] > 0.5)
    arr = arr * (1 + (gan - 1) * a)
    return pm.enfocar(pe.a_img(pm.tono(arr)))


def estilo_a(img):
    arr = pe.a_np(img)
    return pm.enfocar(pe.a_img(pm.tono(arr * pm.ganancia(arr, fuerza=0.6))))


def mini(img, c):
    w, h = img.size
    lado = min(w, h) / c["zoom"]
    x, y = c["x"] * w - lado / 2, c["y"] * h - lado / 2
    return img.crop((round(x), round(y), round(x + lado), round(y + lado))).resize((MINI, MINI), Image.LANCZOS)


def etiqueta(archivo):
    ampliada = ".ampliada" in archivo
    partes = Path(archivo).stem.replace(".ampliada", "").split("_")
    angulo = {"cenital": "Cenital", "45": "45°", "frontal": "Frontal", "detalle": "Detalle"}.get(partes[-2], partes[-2])
    return f"{angulo} {partes[-1]}" + (" · mesa ampliada" if ampliada else "")


# ---------- antes / después (capturas/estilos/revision/antes-despues.html) ----------
def _vista_mascara(img, m, destino):
    a = np.asarray(m).astype(np.float32)[..., None] / 255
    v = Image.fromarray((np.asarray(img).astype(np.float32) * (0.22 + 0.78 * a)).astype(np.uint8))
    v.thumbnail((560, 560))
    v.save(destino, quality=80)


def _contorno_zona(f_amp, destino):
    im = Image.open(AMPLIADAS / f_amp).convert("RGB")
    z = np.asarray(Image.open(AMPLIADAS / f_amp.replace(".ampliada.jpg", ".ampliada-zona.png")).convert("L").resize(im.size)) > 128
    g = max(3, im.width // 300)
    borde = (z ^ np.roll(z, g, 0)) | (z ^ np.roll(z, g, 1))
    a = np.asarray(im).copy()
    a[borde] = (255, 214, 0)
    im = Image.fromarray(a)
    im.thumbnail((560, 560))
    im.save(destino, quality=80)


def antes_despues(sel, nombres):
    from html import escape as e
    img_dir = REVISION / "img"
    filas_m = []
    for id_, cfg in pm.PLATOS_D.items():
        archivo, giro = sel[id_]["origen"], sel[id_].get("giro", 0)
        trabajo = a_largo(abrir(archivo, giro), LARGO_TRABAJO)
        extra = pm.mascara_blanco(trabajo) if cfg.get("blanco") else None
        rembg_cfg = {**cfg, "modelo": cfg["modelo"]}
        nativo = NATIVO.get(cfg["modelo"])
        if nativo:                                             # antes: rembg (ONNX) · después: BiRefNet en local
            cache = MASCARAS / f"{Path(archivo).stem}-g{giro}-{cfg['modelo']}.png"
            antes = pm.limpiar(Image.open(cache), cfg.get("casco"), extra) if cache.exists() else None
            despues = mascara(archivo, giro, trabajo, cfg, {})
            iou = None
            if antes is not None:
                x, y = np.asarray(antes) > 128, np.asarray(despues) > 128
                iou = (x & y).sum() / max((x | y).sum(), 1)
            veredicto = "BiRefNet en local" + (f": igual que con rembg ({iou:.0%} de coincidencia)" if iou is not None else "")
            textos = ("Antes · rembg " + cfg["modelo"], "Después · BiRefNet (elegido)")
        else:                                                  # se queda rembg: BiRefNet lo hace peor
            antes = mascara(archivo, giro, trabajo, {**cfg, "modelo": "birefnet"}, {})
            despues = mascara(archivo, giro, trabajo, rembg_cfg, {})
            veredicto = f"Se queda rembg {cfg['modelo']}: BiRefNet pierde la tabla o el plato blanco"
            textos = ("BiRefNet (descartado)", "rembg " + cfg["modelo"] + " (elegido)")
        partes = []
        for clave, m, txt in (("antes", antes, textos[0]), ("despues", despues, textos[1])):
            if m is None:
                continue
            _vista_mascara(trabajo, m, img_dir / f"ad-m-{id_}-{clave}.jpg")
            partes.append(f'<figure><img src="img/ad-m-{id_}-{clave}.jpg" alt="" loading="lazy"><figcaption>{e(txt)}</figcaption></figure>')
        filas_m.append(f'<section><h3>{e(nombres.get(id_, "Bowl Jana"))}</h3><p>{e(veredicto)}</p><div class="par">{"".join(partes)}</div></section>')

    informe = json.loads((AMPLIADAS / "informe.json").read_text()) if (AMPLIADAS / "informe.json").exists() else {}
    filas_a = []
    for f, i in informe.items():
        antes = f'<figure><img src="img/mini-{e(f)}" alt="" loading="lazy"><figcaption>Antes · centrado automático</figcaption></figure>'
        if i["estado"] == "ampliada":
            amp = i["archivo"]
            _contorno_zona(amp, img_dir / f"ad-z-{amp}")
            cuerpo = (antes + f'<figure><img src="img/ad-z-{e(amp)}" alt="" loading="lazy"><figcaption>LaMa: en amarillo lo que rellena la IA</figcaption></figure>'
                      f'<figure><img src="img/mini-{e(amp)}" alt="" loading="lazy"><figcaption>Después · en la carta (D)</figcaption></figure>')
            clase = "ok"
        else:
            cuerpo, clase = antes, ("repetir" if i["estado"] == "repetir" else "")
        filas_a.append(f'<section><h3>{e(nombres.get(i["producto"], i["producto"]))} · {e(etiqueta(f))} <span class="marca {clase}">{e(i["estado"])}</span></h3>'
                       f'<p>{e(i["motivo"])}</p><div class="par">{cuerpo}</div></section>')
    (REVISION / "antes-despues.html").write_text(f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Antes y después · revisión de fotos</title>
<link rel="stylesheet" href="revision.css"></head><body>
<header class="cabecera"><p><a href="./">← Revisión de fotos</a></p><h1>Antes y después</h1>
<p>1) Recorte del fondo para el estilo D: rembg → BiRefNet. 2) Ampliar solo la mesa con IA (IOPaint, LaMa) donde el producto no cabe.
Regla: la IA nunca inventa ni cambia comida ni el plato; si haría falta, la foto queda como «repetir».</p></header>
<main class="antes-despues">
<h2>1 · Recorte del fondo (máscara del producto)</h2>
<p class="nota-ad">La parte oscura es lo que se sustituye por la mesa en el estilo D.</p>
{''.join(filas_m)}
<h2>2 · Ampliar la mesa (outpainting)</h2>
<p class="nota-ad">LaMa solo rellena franjas nuevas lejos del producto y la foto queda idéntica fuera de ellas (comprobado píxel a píxel).
En el estilo D esa mesa rellenada se sustituye además por la mesa buena: en la foto final no queda nada inventado.</p>
{''.join(filas_a) or '<p>Sin datos: corre .venv/bin/python scripts/ampliar-mesa.py</p>'}
</main></body></html>
""")


def main():
    solo = None
    if "--solo" in sys.argv:
        solo = set(sys.argv[sys.argv.index("--solo") + 1].split(","))
    sel = json.loads((RAIZ / "scripts/fotos-seleccion.json").read_text())["fotos"]
    giros = {f["origen"]: f.get("giro", 0) for f in sel.values()}
    nombres = nombres_carta()
    for d in (ESTILO, MASCARAS, REVISION / "img"):
        d.mkdir(parents=True, exist_ok=True)
    auto = json.loads(AUTO.read_text()) if AUTO.exists() else {}
    sesiones = {}
    productos = []
    for id_, cfg_sel in sel.items():
        prefijo = cfg_sel["origen"].split("_")[0]
        bebida = id_ in pm.BEBIDAS
        candidatas = sorted(p.name for p in ORIG.glob(prefijo + "_*.jpg"))
        if not bebida:                                         # solo en D: la mesa que inventa LaMa se sustituye por la mesa buena
            candidatas += sorted(p.name for p in AMPLIADAS.glob(prefijo + "_*.ampliada.jpg"))
        cfg = {"modelo": MODELO_BEBIDAS} if bebida else (pm.PLATOS_D.get(id_) or CONFIG_EXTRA[id_])
        lista = []
        for archivo in candidatas:
            giro = giros.get(archivo, 0)
            if not solo or id_ in solo or archivo not in auto:
                img = abrir(archivo, giro)
                trabajo = a_largo(img, LARGO_TRABAJO)
                m = mascara(archivo, giro, trabajo, cfg, sesiones)
                auto[archivo] = {**centrado_auto(m), "giro": giro}
                grande = a_largo(img, LARGO_ESTILO)
                estilada = estilo_a(grande) if bebida else estilo_d(grande, m)
                estilada.save(ESTILO / archivo, quality=92)
                a_largo(estilada, LARGO_VISTA).save(REVISION / "img" / archivo, quality=82, optimize=True)
                mini(estilada, auto[archivo]).save(REVISION / "img" / f"mini-{archivo}", quality=80, optimize=True)
                c = auto[archivo]
                print(f"  {'✓' if c['cabe'] else '✗ no cabe:'} {archivo} {c['motivo']}"
                      + (f" (margen {c['margen']:.0%})" if c["cabe"] and c["margen"] < MARGEN - 0.005 else ""), flush=True)
            w, h = Image.open(REVISION / "img" / archivo).size
            lista.append({"archivo": archivo, "etiqueta": etiqueta(archivo), "w": w, "h": h, "auto": auto[archivo]})
        productos.append({"id": id_, "nombre": nombres.get(id_, "Bowl Jana"), "estilo": "A cálida" if bebida else "D",
                          "elegidaCarta": cfg_sel["origen"], "candidatas": lista})
        print("✓", id_, flush=True)
    AUTO.write_text(json.dumps(auto, ensure_ascii=False, indent=1))
    guardada = json.loads(SELECCION.read_text()) if SELECCION.exists() else None
    datos = {"generado": datetime.now(timezone.utc).isoformat(timespec="seconds"), "productos": productos, "seleccion": guardada}
    (REVISION / "datos.js").write_text("window.REVISION = " + json.dumps(datos, ensure_ascii=False) + ";\n")
    antes_despues(sel, nombres)
    # Fuentes en scripts/revision/ (la plantilla es .tpl para que GitHub Pages no la sirva como página).
    for origen, destino in (("index.tpl", "index.html"), ("revision.js", "revision.js"), ("revision.css", "revision.css")):
        (REVISION / destino).write_text((RAIZ / "scripts" / "revision" / origen).read_text())
    print(f"→ {REVISION.relative_to(RAIZ)}/ · {sum(len(p['candidatas']) for p in productos)} fotos de {len(productos)} productos")


if __name__ == "__main__":
    main()
