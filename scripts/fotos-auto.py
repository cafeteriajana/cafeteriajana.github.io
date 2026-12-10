"""Fotos automáticas: elige foto, encaja el producto ENTERO (bandeja o plato incluidos) centrado con margen igual,
aplica el estilo de la mezcla y deja un cuadrado por producto en fotos-originales/auto/<id>.jpg (no se sube).

Uso:  .venv/bin/python scripts/fotos-auto.py [--solo id,id] [--relleno lama|espejo]
Luego: npm run carta-prueba   (procesar-fotos --estilo auto → copia de la carta en capturas/estilos/carta-prueba/)

Decisiones por producto en DECISIONES (foto elegida mirando todas las candidatas: nítida, bien iluminada, producto y
bandeja enteros, la más apetecible). Modos:
  D     platos y dulces cuya máscara (BiRefNet/rembg) incluye el plato o la tabla: fondo → mesa común con sombra.
  real  bandejas de madera y platos negros que ningún modelo recorta bien: se deja la mesa real de la foto con el
        tono común (si se recortara, D borraría la bandeja o el plato). Bandeja/plato localizados con GrabCut (OpenCV).
  A     bebidas y cristal: sin recortar, tono común.
Encajar entera: el cuadrado contiene SIEMPRE el producto entero con su bandeja y MARGEN alrededor. Si la foto no da
para el cuadrado, se amplía SOLO la mesa: en D con la mesa común (el fondo se sustituye igualmente); en real/A con
LaMa (IOPaint, local) o con la mesa real de la foto en espejo (--relleno). Antes de ampliar se comprueba que la franja
de la foto que se prolonga sea solo mesa; si no, se baja el margen (mínimo MARGEN_MIN) y si aun así hace falta
copiar plato o comida, el producto queda "repetir" y la carta conserva su foto actual.
REGLA: la IA nunca genera ni cambia comida, platos ni bandejas.
"""
import importlib.util
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

_spec = importlib.util.spec_from_file_location("pr", Path(__file__).with_name("preparar-revision.py"))
pr = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pr)
pm = pr.pm

RAIZ = pr.RAIZ
SALIDA = pr.ORIG / "auto"
IOPAINT = RAIZ / ".venv-iopaint" / "bin" / "iopaint"
LARGO = 2400
LADO_FINAL = 1600
MARGEN, MARGEN_MIN = 0.09, 0.03
ALTO_FICHA = 0.8    # ficha del móvil 5:4 sobre el cuadrado (recorta arriba y abajo)
ANCHO_FICHA = 0.87  # ficha de ordenador 4:4,6 (recorta los lados)
ANCHO_PORTADA = 0.75  # portada de sección en el inicio, 3:4: el primer plato de cada sección
DISTANCIA = 40      # px (a 2400) entre lo que se refleja y el producto
BANDA_MIN = 80      # px: franja de mesa mínima para reflejar

DECISIONES = {
    # id: foto, modo, modelo (máscara), blanco (plato blanco), casco (contorno convexo), bandeja (GrabCut)
    "ftor": {"foto": "ftor-desayuno-marroqui_cenital_2.jpg", "modo": "D", "modelo": "birefnet"},
    "desayuno-beldi": {"foto": "beldi_cenital_1.jpg", "modo": "real", "bandeja": True},
    "brunch-jana": {"foto": "brunch-jana_cenital_1.jpg", "modo": "D", "modelo": "isnet-general-use", "casco": True},
    "bowl-jana": {"foto": "bowl-jana_45_1.jpg", "modo": "D", "modelo": "u2net", "casco": True},
    "magdalenas": {"foto": "magdalenas_cenital_1.jpg", "modo": "real", "bandeja": True, "giro": 90},
    "magdalenas-integrales": {"foto": "magdalenas-integrales_45_1.jpg", "modo": "D", "modelo": "birefnet", "blanco": True, "casco": True,
                              "alt": "Magdalena integral con semillas de girasol y calabaza en un plato blanco"},
    "roll-nutella-pistacho": {"foto": "roll-de-nutella-o-pistacho_cenital_2.jpg", "modo": "D", "modelo": "birefnet", "blanco": True, "casco": True},
    "bizcocho-chocolate": {"foto": "bizcocho-de-chocolate_frontal_1.jpg", "modo": "D", "modelo": "u2net", "casco": True},
    "mini-pizzas": {"foto": "mini-pizzas_cenital_1.jpg", "modo": "real", "bandeja": True,
                    "alt": "Tres mini-pizzas de verduras asadas con queso fundido en una tabla de madera, vistas desde arriba"},
    "bocadillo": {"foto": "bocadillo_cenital_1.jpg", "modo": "D", "modelo": "birefnet", "blanco": True, "casco": True},
    "bikini": {"foto": "bikini_cenital_1.jpg", "modo": "real", "bandeja": True},
    "pastela-brewat": {"foto": "pastela-y-brewat_cenital_1.jpg", "modo": "real", "bandeja": True},
    "te-vaso": {"foto": "te-marroqui_frontal_1.jpg", "modo": "A",
                "alt": "Tetera plateada y vaso de té marroquí con hierbabuena sobre un tapete bordado y bandeja plateada"},  # la bandeja de plata ya entra en la máscara
    "cafe-con-leche": {"foto": "cafe-con-leche_45_1.jpg", "modo": "A", "zona": "isnet-general-use", "cenital": True},  # isnet coge el plato negro
    "zumo-naranja": {"foto": "zumo-de-naranja_frontal_1.jpg", "modo": "A"},
    "batido-fruta-dragon": {"foto": "batido-de-fruta-del-dragon_frontal_1.jpg", "modo": "A"},
    "batido-proteinas-chocolate": {"foto": "batido-de-proteinas-de-chocolate_frontal_1.jpg", "modo": "A"},
    "zah-zah": {"foto": "zah-zah_frontal_2.jpg", "modo": "A"},
}


# ---------- dónde está el producto ----------
def bandeja_grabcut(img, comida):
    """Bandeja o plato que rodea a la comida (GrabCut a 1200 px). Si se escapa a la mesa (toca el borde o crece
    demasiado), se repite con una zona de búsqueda más pequeña."""
    peq = pr.a_largo(img, 1200)
    c = np.asarray(Image.fromarray(comida.astype(np.uint8) * 255).resize(peq.size)) > 128
    a = cv2.cvtColor(np.asarray(peq), cv2.COLOR_RGB2BGR)
    h, w = c.shape
    ys, xs = np.where(c)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    for ampliar in (0.35, 0.2, 0.1):
        gc = np.full((h, w), cv2.GC_BGD, np.uint8)
        py, px = int((y1 - y0) * ampliar) + 12, int((x1 - x0) * ampliar) + 12
        gc[max(0, y0 - py):y1 + py, max(0, x0 - px):x1 + px] = cv2.GC_PR_BGD
        gc[max(0, y0 - py // 2):y1 + py // 2, max(0, x0 - px // 2):x1 + px // 2] = cv2.GC_PR_FGD
        gc[c] = cv2.GC_FGD
        cv2.grabCut(a, gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
        m = (gc == cv2.GC_FGD) | (gc == cv2.GC_PR_FGD)
        lab, _ = ndimage.label(m)
        m = np.isin(lab, [i for i in np.unique(lab[c]) if i])
        m = ndimage.binary_fill_holes(ndimage.binary_opening(m, iterations=3))
        ys2, xs2 = np.where(m)
        toca = xs2.min() <= 2 or ys2.min() <= 2 or xs2.max() >= w - 3 or ys2.max() >= h - 3
        if not toca and m.sum() < 3.5 * c.sum():
            break
    return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize(img.size, Image.NEAREST)) > 128


def mascaras(id_, d, img):
    """(máscara para el estilo D o None, zona del producto entero para encuadrar)."""
    trabajo = pr.a_largo(img, pr.LARGO_TRABAJO)
    archivo, giro = d["foto"], d.get("giro", 0)
    if d["modo"] == "D":
        m = pr.mascara(archivo, giro, trabajo, {"modelo": d["modelo"], "blanco": d.get("blanco"), "casco": d.get("casco")}, {})
        m = m.resize(img.size, Image.BILINEAR)
        return m, np.asarray(m) > 128
    comida = np.asarray(pr.mascara(archivo, giro, trabajo, {"modelo": d.get("zona", "birefnet")}, {}).resize(img.size, Image.BILINEAR)) > 128
    zona = comida | bandeja_grabcut(img, comida) if d.get("bandeja") else comida
    return None, zona


# ---------- encajar entera ----------
def mesa_sola(img, zona, caja, umbral_oscuro=0.05, umbral_tono=0.30, fondo=False):
    """¿La franja caja=(x0,y0,x1,y1) de la foto es solo mesa (ni plato negro ni comida)? Mismo criterio que ampliar-mesa.
    fondo=True (bebidas de frente): vale también la pared del fondo; basta con que no haya producto cerca."""
    a = np.asarray(img).astype(np.float32) / 255
    x0, y0, x1, y1 = caja
    if x1 <= x0 or y1 <= y0:
        return True
    if zona[y0:y1, x0:x1].any():
        return False
    if fondo:
        return True
    lum = a.mean(axis=2)
    mesa = np.median(a[(lum > np.percentile(lum, 30)) & (lum < np.percentile(lum, 70)) & ~zona], axis=0)
    z = a[y0:y1, x0:x1].reshape(-1, 3)
    oscuro = (z.mean(axis=1) < 0.45 * mesa.mean()).mean()
    tono = (np.linalg.norm(z / np.maximum(z.sum(axis=1, keepdims=True), 1e-3) - mesa / mesa.sum(), axis=1) > 0.06).mean()
    return oscuro <= umbral_oscuro and tono <= umbral_tono


def encuadre(img, zona, modo, ancho_util=ANCHO_FICHA, madera=False):
    """Cuadrado (x, y, lado) en coordenadas de la foto, con el producto centrado. Puede salirse de la foto (= ampliar).
    Devuelve también el margen usado o None + motivo si no se puede sin inventar."""
    w, h = img.size
    ys, xs = np.where(zona)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    borde = round(min(w, h) * 0.006)
    if x0 <= borde or y0 <= borde or x1 >= w - borde or y1 >= h - borde:
        return None, "el producto o su bandeja salen cortados en la foto"
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    for margen in np.arange(MARGEN, MARGEN_MIN - 1e-6, -0.01):
        # la ficha del móvil es 5:4 (recorta un 10 % arriba y abajo del cuadrado): el producto tiene que caber con
        # margen en esa franja central, no solo en el cuadrado
        lado = int(np.ceil(max((x1 - x0) / ancho_util, (y1 - y0) / ALTO_FICHA) / (1 - 2 * margen)))
        X, Y = round(cx - lado / 2), round(cy - lado / 2)
        dentro = X >= 0 and Y >= 0 and X + lado <= w and Y + lado <= h
        # 1) centrado de verdad: sin ampliar, en D con mesa común o, en real/A, reflejando solo mesa
        if dentro or modo == "D" or bandas(img, zona, (X, Y, lado), fondo=modo == "A") is not None:
            return (X, Y, lado, float(margen)), ""
        # 2) si no, desplazado lo justo dentro de la foto (el producto queda algo descentrado pero entero)
        if lado <= min(w, h):
            X2, Y2 = min(max(X, 0), w - lado), min(max(Y, 0), h - lado)
            if X2 + lado * (1 - ancho_util) / 2 <= x0 and X2 + lado * (1 + ancho_util) / 2 >= x1 \
                    and Y2 + lado * (1 - ALTO_FICHA) / 2 <= y0 and Y2 + lado * (1 + ALTO_FICHA) / 2 >= y1:
                return (X2, Y2, lado, float(margen)), ""
    if madera:   # vista cenital sin mesa suficiente para reflejar: se compone en D sobre la mesa común
        lado = int(np.ceil(max((x1 - x0) / ancho_util, (y1 - y0) / ALTO_FICHA) / (1 - 2 * MARGEN)))
        return (round(cx - lado / 2), round(cy - lado / 2), lado, MARGEN, "madera"), ""
    return None, "para encajarlo entero habría que prolongar plato o comida (no se inventa)"


def bandas(img, zona, caja, fondo=False):
    """Profundidad de la franja de solo mesa (lejos del producto) junto a cada borde que hay que prolongar:
    {lado: (prolongar, franja)} o None si algún lado no tiene mesa suficiente."""
    X, Y, lado = caja[:3]
    w, h = img.size
    lejos = ndimage.binary_dilation(zona[::4, ::4], iterations=DISTANCIA // 4 + 1)
    lejos = np.repeat(np.repeat(lejos, 4, 0), 4, 1)[:h, :w]
    ext = {"arriba": -Y, "abajo": Y + lado - h, "izquierda": -X, "derecha": X + lado - w}
    out = {}
    for lado_, e in ext.items():
        if e <= 0:
            continue
        hondo = h if lado_ in ("arriba", "abajo") else w
        k = min(e, hondo)
        while k >= min(e, BANDA_MIN):
            caja_b = {"arriba": (0, 0, w, k), "abajo": (0, h - k, w, h),
                      "izquierda": (0, 0, k, h), "derecha": (w - k, 0, w, h)}[lado_]
            if mesa_sola(img, lejos, caja_b, fondo=fondo):
                break
            k = int(k * 0.85)
        if k < min(e, BANDA_MIN):
            return None
        out[lado_] = (e, k)
    return out


def lienzo(img, caja):
    """Recorte cuadrado; lo que cae fuera de la foto queda marcado como hueco."""
    X, Y, lado = caja[:3]
    w, h = img.size
    out = Image.new("RGB", (lado, lado), (128, 128, 128))
    out.paste(img, (-X, -Y))
    hueco = np.ones((lado, lado), bool)
    hueco[max(0, -Y):min(lado, h - Y), max(0, -X):min(lado, w - X)] = False
    return out, hueco


def espejo(img, zona, caja, fondo=False):
    """Rellena el hueco reflejando SOLO la franja de mesa junto a cada borde (en vaivén si es más estrecha que el
    hueco): continua en la costura, sin IA y sin copiar nunca plato ni comida."""
    X, Y, lado = caja[:3]
    a = np.asarray(img)
    b = bandas(img, zona, caja, fondo)
    def vaiven(banda, e, eje):            # banda empieza en el borde; devuelve e filas/columnas hacia fuera
        k = banda.shape[eje]
        j = np.arange(e) % (2 * k)
        return np.take(banda, np.where(j < k, j, 2 * k - 1 - j), axis=eje)
    if "arriba" in b:
        e, k = b["arriba"]; a = np.concatenate([vaiven(a[:k], e, 0)[::-1], a], 0)
    if "abajo" in b:
        e, k = b["abajo"]; a = np.concatenate([a, vaiven(a[::-1][:k], e, 0)], 0)
    if "izquierda" in b:
        e, k = b["izquierda"]; a = np.concatenate([vaiven(a[:, :k], e, 1)[:, ::-1], a], 1)
    if "derecha" in b:
        e, k = b["derecha"]; a = np.concatenate([a, vaiven(a[:, ::-1][:, :k], e, 1)], 1)
    y0 = Y + b.get("arriba", (0,))[0]
    x0 = X + b.get("izquierda", (0,))[0]
    return Image.fromarray(np.ascontiguousarray(a[y0:y0 + lado, x0:x0 + lado]))


def linea_mesa(img, zona):
    """Fila (coordenadas de la foto) donde empieza la mesa en una foto de frente: por encima, pared de fondo.
    Es el salto de luz horizontal más fuerte por encima de la mitad del producto (canto de la mesa o, si la pared
    tiene una moldura más marcada, la moldura: lo de arriba se desenfoca y lo de abajo son líneas verticales, que
    en espejo no se notan); la media de cada fila se hace fuera del producto."""
    a = np.asarray(img.convert("L")).astype(np.float32)
    ys = np.where(zona.any(axis=1))[0]
    medio = (ys.min() + ys.max()) // 2
    fuera = np.where(zona, np.nan, a)
    filas = ndimage.gaussian_filter1d(np.nan_to_num(np.nanmean(fuera, axis=1), nan=np.nanmean(fuera)), 4)
    paso = 15                                                  # salto de luz entre 15 filas por encima y por debajo
    borde = np.abs(filas[2 * paso:] - filas[:-2 * paso])[:max(0, medio - paso)]
    return int(borde.argmax()) + 2 * paso if len(borde) and borde.max() >= 6 else 0


def desenfocar_fondo(lz, hueco, alto):
    """Desenfoca lo reflejado de la pared (filas del lienzo < alto), como fuera de foco; la foto real no se toca.
    Transición de 60 px en la costura."""
    from PIL import ImageFilter
    borroso = lz.filter(ImageFilter.GaussianBlur(lz.size[0] / 35))
    m = (hueco & (np.arange(lz.size[1])[:, None] < alto)).astype(np.float32)
    d = ndimage.distance_transform_edt(m == 0)                         # distancia a lo reflejado
    peso = np.where(m > 0, 1.0, np.clip(1 - d / 30, 0, 1)) * (np.arange(lz.size[1])[:, None] < alto + 30)
    a = np.asarray(lz).astype(np.float32) * (1 - peso[..., None]) + np.asarray(borroso).astype(np.float32) * peso[..., None]
    return Image.fromarray(a.round().astype(np.uint8))


def lama(trabajos):
    """trabajos: {id: (lienzo, hueco)} → {id: lienzo relleno} con IOPaint (LaMa, local). Fuera del hueco no cambia nada."""
    if not trabajos:
        return {}
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for d in ("img", "mask", "out"):
            (tmp / d).mkdir()
        for id_, (lz, hueco) in trabajos.items():
            lz.save(tmp / "img" / f"{id_}.png")
            Image.fromarray(ndimage.binary_dilation(hueco, iterations=2).astype(np.uint8) * 255).save(tmp / "mask" / f"{id_}.png")
        subprocess.run([str(IOPAINT), "run", "--model=lama", "--device=mps", f"--image={tmp / 'img'}",
                        f"--mask={tmp / 'mask'}", f"--output={tmp / 'out'}"], check=True, capture_output=True)
        out = {}
        for id_, (lz, hueco) in trabajos.items():
            r = Image.open(tmp / "out" / f"{id_}.png").convert("RGB")
            a, b = np.asarray(r).astype(int), np.asarray(lz).astype(int)
            fuera = ~ndimage.binary_dilation(hueco, iterations=2)
            assert np.abs(a - b).max(axis=2)[fuera].max() <= 2, f"{id_}: LaMa tocó la foto fuera del hueco"
            out[id_] = r
        return out


def main():
    solo = set(sys.argv[sys.argv.index("--solo") + 1].split(",")) if "--solo" in sys.argv else None
    relleno = sys.argv[sys.argv.index("--relleno") + 1] if "--relleno" in sys.argv else "espejo"
    SALIDA.mkdir(parents=True, exist_ok=True)
    informe_f = SALIDA / "decisiones.json"
    informe = json.loads(informe_f.read_text()) if informe_f.exists() else {}
    pendientes_lama, preparados = {}, {}
    portadas = set(json.loads(subprocess.run(["node", "--input-type=module", "-e",
        'import {cargar} from "./scripts/cargar-carta.mjs"; console.log(JSON.stringify(cargar().CARTA.secciones.map((s) => s.platos[0].id)))'],
        cwd=RAIZ, capture_output=True, text=True, check=True).stdout))
    for id_, d in DECISIONES.items():
        if solo and id_ not in solo:
            continue
        img = pr.a_largo(pr.abrir(d["foto"], d.get("giro", 0)), LARGO)
        m, zona = mascaras(id_, d, img)
        caja, motivo = encuadre(img, zona, d["modo"], ANCHO_PORTADA if id_ in portadas else ANCHO_FICHA,
                                madera=d["modo"] == "real" or d.get("cenital", False))
        if caja is None:
            informe[id_] = {**d, "estado": "repetir", "motivo": motivo}
            print(f"✗ {id_}: REPETIR · {motivo}", flush=True)
            continue
        lz, hueco = lienzo(img, caja)
        amplia = bool(hueco.any())
        a_d = d["modo"] == "D" or len(caja) > 4       # D, o vista cenital que solo encaja entera sobre la mesa común
        if a_d:
            if m is None:                                # máscara = producto entero con su bandeja o plato
                m = Image.fromarray(zona.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(1.5))
            mz = Image.new("L", lz.size, 0)
            mz.paste(m, (-caja[0], -caja[1]))
            final = pr.estilo_d(lz, mz)
        else:
            if amplia and relleno == "lama":
                pendientes_lama[id_] = (lz, hueco)
            elif amplia:
                lz = espejo(img, zona, caja, fondo=d["modo"] == "A")
                if d["modo"] == "A":                      # pared de fondo reflejada: desenfocada, como fuera de foco
                    lz = desenfocar_fondo(lz, hueco, linea_mesa(img, zona) - caja[1])
            preparados[id_] = lz
        if a_d:
            final.resize((LADO_FINAL, LADO_FINAL), Image.LANCZOS).save(SALIDA / f"{id_}.jpg", quality=92)
        informe[id_] = {**d, "estado": "ok", "margen": round(caja[3], 2), "ampliada": amplia,
                        "relleno": ("mesa común (D)" if a_d else relleno) if amplia else "",
                        "estilo": "D" if a_d else "A",
                        "zona_nueva": round(float(hueco.mean()), 3)}
        print(f"✓ {id_}: {d['modo']} · margen {caja[3]:.0%}" + (f" · mesa ampliada {hueco.mean():.0%}" if amplia else ""), flush=True)
    for id_, r in lama(pendientes_lama).items():
        preparados[id_] = r
    for id_, lz in preparados.items():
        final = pr.estilo_a(lz)
        final.resize((LADO_FINAL, LADO_FINAL), Image.LANCZOS).save(SALIDA / f"{id_}.jpg", quality=92)
    informe_f.write_text(json.dumps(informe, ensure_ascii=False, indent=1))
    print(f"→ {SALIDA.relative_to(RAIZ)}/ · {sum(1 for i in informe.values() if i['estado'] == 'ok')} listas, "
          f"{sum(1 for i in informe.values() if i['estado'] == 'repetir')} repetir")


if __name__ == "__main__":
    main()
