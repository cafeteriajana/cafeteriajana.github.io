"""Fotos de la entrega v1: el MISMO tamaño y centrado en todas, con Ftor de referencia.

Uso:  .venv/bin/python scripts/fotos-v1.py [--solo id,id] [--sin-retoque] [--salida carpeta]
Luego: node scripts/procesar-fotos.mjs --estilo auto [--solo id,id]   (WebP 600/1200 en img/platos/)

Tamaño: "ocupación" = raíz del área de la caja del producto (con su plato o bandeja) / lado del cuadrado. Se mide en
Ftor (OCUPACION) y se aplica a todos; solo se aleja más si el producto, así, no cabe con MARGEN_MIN en la franja
visible de la ficha (5:4 en móvil, 4:4,6 en ordenador, 3:4 en la portada de sección). Con "corte": True (Beldi) se
prioriza el tamaño aunque los extremos de la bandeja queden algo cortados en la ficha.
Platos y dulces: estilo D (producto con su plato o bandeja sobre la mesa común con sombra); como el fondo entero se
sustituye, alejar o enderezar solo añade mesa común. Bebidas: recortadas (BiRefNet o isnet) sobre fondo blanco con
una sombra suave debajo, todas a la misma altura.
Retoque de color (por defecto): antes del recorte y del fondo, cada foto pasa por la ganancia de siempre (todas parten
del mismo blanco) y luego por el retoque de Jana (scripts/retoque-jana.cube + nitidez de retoque-jana.json, ajustados
con scripts/retoque.py sobre el par de referencia). Es solo color, luz y nitidez, sin IA generativa; sustituye a la
curva de tono anterior en el producto. La madera D y el blanco de las bebidas quedan como estaban. --sin-retoque
vuelve a la corrección anterior.
REGLA: la IA nunca genera ni cambia comida, platos ni bandejas (solo se recorta y se cambia el fondo).
Salida: fotos-originales/auto/<id>.jpg (1600 px) y auto/decisiones.json, que es lo que lee procesar-fotos --estilo auto.
"""
import importlib.util
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

_spec = importlib.util.spec_from_file_location("fa", Path(__file__).with_name("fotos-auto.py"))
fa = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(fa)
pr, pm, pe = fa.pr, fa.pm, fa.pm.pe
sys.path.insert(0, str(Path(__file__).parent))
import retoque  # noqa: E402

RETOQUE = "--sin-retoque" not in sys.argv

RAIZ, SALIDA = fa.RAIZ, fa.SALIDA
if "--salida" in sys.argv:   # otra carpeta (p. ej. el «antes» de la página de retoque); procesar-fotos lee solo auto/
    SALIDA = RAIZ / sys.argv[sys.argv.index("--salida") + 1]
LARGO, LADO_FINAL = fa.LARGO, fa.LADO_FINAL
ALTO_FICHA, ANCHO_FICHA, ANCHO_PORTADA = fa.ALTO_FICHA, fa.ANCHO_FICHA, fa.ANCHO_PORTADA
MARGEN_MIN = 0.03          # margen mínimo dentro de la franja visible
MARGEN_BEBIDA = 0.10       # bebidas: margen en la franja visible (las copas altas quedan todas a la misma altura)
BLANCO = np.array([252, 251, 249], np.float32) / 255
# Bebidas (2026-12-11): fondo TRANSPARENTE (PNG/WebP con alfa) para que se vea el crema de la tarjeta (--papel).
# PAPEL solo sirve para aclarar lo que se ve a través del cristal y para comprobar halos; nunca se pinta de fondo.
PAPEL = np.array([251, 246, 239], np.float32) / 255
SOMBRA = np.array([34, 21, 12], np.float32) / 255     # --chocolate: la sombra del vaso, con alfa

# id: foto, estilo (D | blanco), mascara (modelo), zona (bandeja con GrabCut), blanco/casco (retoques de máscara),
# enderezar ("auto" = eje largo de la bandeja en horizontal), corte (prioriza el tamaño), cenital (bebida vista desde arriba),
# alejar (fracción: aleja el zoom, p. ej. 0.04, si la curva del arco roza la bandeja; nunca más allá de la foto), giro (grados, solo cenitales verticales: así caben apaisadas sin cortar el plato), aprobada (foto de retocadas/: sin LUT ni ganancia ni enfoque), estilo "tal-cual" (sin madera ni blanco: recorte),
# caja [x0, y0, x1, y1] (fracción: zona del producto a mano si la máscara no lo coge entero), quitar (cajas del fondo que salen de la máscara: otro plato, pared; nunca comida ni el plato del producto)
DECISIONES = {
    # Solo fotos aprobadas (regla de Adam, 2026-12-10): fotos-originales/aprobadas/ (las que manda la clienta) y
    # retocadas/. Ninguna foto de la sesión de fotos (salvo el yogur, que Adam mantiene). Producto sin foto aprobada =
    # sin foto. Todas sin LUT, ganancia ni enfoque ("aprobada"); solo encuadre y tamaño.
    # Ftor y Beldi: SIN FOTO desde 2026-12-11 (decisión de Adam): tarjeta de texto. Se dejan comentadas por si vuelven.
    # Ftor (2026-12-11, 4.º cambio): aprobadas/ftor-nueva.jpg (bandeja negra ovalada, sartén con dos huevos arriba, pan,
    # aceitunas y aceite), vertical. En vertical la comida no cabe entera en 5:4 (ocupa el 80 % del alto) y el arco corta
    # los huevos: girada. Opciones enseñadas a Adam: 90° (elegida: mango de la sartén hacia abajo; comida entera y
    # centrada) y 270° (mango hacia arriba; también entera). Cajas de comida: 90° [0.05, 0.09, 0.87, 0.80];
    # 270° [0.13, 0.20, 0.95, 0.91]; vertical [0.11, 0.15, 0.78, 0.95].
    #     "ftor": {"foto": "aprobadas/ftor-nueva.jpg", "aprobada": True, "giro": 90, "modelo": "birefnet",
    #              "comida": [0.05, 0.09, 0.87, 0.80],
    #              "alt": "Ftor visto desde arriba: dos huevos en sartén de hierro sobre una bandeja negra, con pan, aceitunas y aceite de oliva"},
    # 2026-12-11 (clienta): fotos nuevas ya retocadas (aprobadas/): Ftor (ftor-nueva-2.jpg, ya bien orientada: sin giro) y
    # tres tostadas + tostada francesa. Tostada de chocolate y plátano: sin foto aún.
    "ftor": {"foto": "aprobadas/ftor-nueva-2.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.04, 0.20, 0.98, 0.91]},
    "tostada-atun": {"foto": "aprobadas/tostada-atun.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.09, 0.10, 0.89, 0.82]},
    "tostada-francesa": {"foto": "aprobadas/tostada-francesa-nueva.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.08, 0.13, 0.93, 0.72]},
    # "tostada-tomate-huevo": {"foto": "aprobadas/tostada-huevo.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.04, 0.06, 0.96, 0.86]},
    "tostada-salmon-aguacate": {"foto": "aprobadas/tostada-salmon.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.05, 0.05, 0.96, 0.82]},
    # Brunch: el producto es el plato Y la tabla (zumo, yogur, aceitunas); la máscara solo coge el plato: caja a mano.
    # 2026-12-11 (clienta): foto nueva aprobadas/brunch-jana-nueva.jpg (janabrunchnueava.jpg): bandeja redonda vertical; girada 90° para que quepa apaisada.
    "brunch-jana": {"foto": "aprobadas/brunch-jana-nueva.jpg", "comida": [0.0, 0.07, 1.0, 0.99], "aprobada": True, "giro": 90, "modelo": "birefnet"},
    "yogur-granola": {"foto": "aprobadas/yogur-granola.jpg", "comida": [0.08, 0.01, 0.82, 0.84], "aprobada": True, "modelo": "birefnet", "caja": [0.0, 0.11, 1.0, 0.81]},   # JanaBowl.JPG
    # Mini Brunch: tabla con dos tostadas y aceitunas, zumo y la tetera de la bebida: toda la escena (caja a mano).
    "mini-brunch-jana": {"foto": "aprobadas/mini-brunch-jana.jpg", "comida": [0.07, 0.06, 0.94, 0.83], "aprobada": True, "modelo": "birefnet", "caja": [0.0, 0.0, 1.0, 1.0]},
    "msemen": {"foto": "aprobadas/msemen.jpg", "comida": [0.02, 0.0, 0.98, 0.95], "aprobada": True, "modelo": "birefnet"},
    "bocadillo": {"foto": "aprobadas/bocadillo.png", "comida": [0.09, 0.0, 0.96, 0.93], "aprobada": True, "modelo": "birefnet"},
    # "tostada-francesa": {"foto": "aprobadas/tostada-francesa.jpg", "comida": [0.09, 0.0, 0.93, 0.80], "aprobada": True, "modelo": "birefnet"},
    # Nuevos (2026-12-11), fotos de la clienta: crepe (plato blanco con crepe, plátano, nata y frutos rojos) y cheesecake
    # (cuatro: uno de chocolate y tres de frutos rojos; ocupan toda la foto: en 5:4 se cortan un poco arriba y abajo).
    "crepe": {"foto": "aprobadas/crepe.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.10, 0.11, 0.90, 0.84]},
    "cheesecake": {"foto": "aprobadas/cheesecake.jpg", "aprobada": True, "modelo": "birefnet", "comida": [0.0, 0.0, 1.0, 1.0]},
    "minidulces": {"foto": "aprobadas/minidulces.jpg", "comida": [0.0, 0.0, 1.0, 0.97], "aprobada": True, "modelo": "birefnet"},
    # Beldi (2026-12-11): foto de la clienta (~/Downloads/beldi.jpg), tal cual; bandeja entera con la sartén y la mortadela.
    # La foto es 4:3: en 5:4 la bandeja llega justo a los lados y el arco roza sus extremos (1,8 %). Ampliar la mesa de abajo
    # por reflejo se probó (2026-12-11): con la veta en diagonal sale una espiga en la costura. Se deja tal cual.
    #     "desayuno-beldi": {"foto": "aprobadas/beldi.jpg", "comida": [0.09, 0.17, 0.98, 0.72], "aprobada": True, "modelo": "birefnet"},
    # Tostada tomate y huevo: sin foto hasta que Adam mande la nueva (2026-12-10).
    # (histórico) Tostadas sin foto desde 2026-12-11 (clienta, hasta que lleguen las nuevas); entradas comentadas. Antes: capturas del móvil (aprobadas/<id>.png); <id>-foto.jpg es solo la foto, sin barras ni botones.
    # "tostada-chocolate-platano": {"foto": "aprobadas/tostada-chocolate-platano-foto.jpg", "comida": [0.09, 0.14, 0.86, 0.82], "aprobada": True, "modelo": "birefnet", "alejar": 0.08},
    # "tostada-salmon-aguacate": {"foto": "aprobadas/tostada-salmon-aguacate-foto.jpg", "comida": [0.09, 0.12, 0.90, 0.88], "aprobada": True, "modelo": "birefnet"},
    # "tostada-atun": {"foto": "aprobadas/tostada-atun-foto.jpg", "comida": [0.04, 0.14, 0.93, 0.82], "aprobada": True, "modelo": "birefnet"},
    # Bandeja con muchas magdalenas que sigue fuera de la foto por los lados: se ve un trozo.
    # Ampliar la mesa por reflejo (ampliar) se probó el 2026-12-11 (arriba 70 px y abajo 60 px, y solo arriba): con zoom
    # se notaban las costuras del reflejo y las bandas repetidas, y solo bajaba el corte del arco de 5,3 % a 3,0 % (los
    # lados no se pueden ampliar: las magdalenas tocan el borde). Se deja tal cual (decisión de Adam: si se nota, no).
    # 2026-12-11 (Adam): zoom a 4 magdalenas en cuadrícula 2×2 (las dos del centro de cada fila), centradas; las de los
    # lados asoman cortadas (la foto no da para más alto).
    # 2026-12-11 (Adam): girada 3° a la izquierda para que las 4 queden en cuadrícula recta (borde de la bandeja vertical).
    "magdalenas": {"foto": "retocadas/IMG_9105.jpg", "aprobada": True, "giro": 0, "rotar": 3, "modelo": "birefnet",
                              "comida": [0.0, 0.0, 1.0, 1.0],
                              "alt": "Cuatro magdalenas integrales con semillas de girasol, calabaza y sésamo en una bandeja de madera"},
    "tortitas-pistacho": {"foto": "nuevas/tortitas-pistacho.jpg", "modelo": "u2net", "comida": [0.04, 0.18, 0.90, 0.86], "aprobada": True,
                          "alt": "Tortitas apiladas con crema de pistacho y pistacho picado en un plato blanco, con un cuenco de pistachos detrás"},
    # Roll.PNG era una captura del móvil: aprobadas/roll-foto.jpg es solo la foto (sin barras ni botones). Tabla
    # vertical: girada para que quepa apaisada.
    # "roll-nutella-pistacho": {"foto": "aprobadas/roll-foto.jpg", "comida": [0.12, 0.17, 0.93, 0.74], "aprobada": True, "giro": 90, "bandeja": True},
    # bebidas: fondo blanco
    "te-marroqui": {"foto": "retocadas/IMG_9101.jpg", "aprobada": True, "estilo": "blanco", "modelo": "birefnet"},
    # cafe-con-leche: sin foto (decisión de Adam, 2026-12-10); su sitio junto al té lo ocupan los batidos cremosos.
    # Dragón rojo, zumo de naranja y proteínas de chocolate en una ficha (variantes), con la foto de las tres.
    # IMG_9103 (tres copas): retocadas/recortes/IMG_9103-<copa>.jpg es solo un recorte (sin tocar píxeles) alrededor de la
    # copa entera con su adorno (caja de su trozo de IMG_9103-mascara.png, BiRefNet sobre la foto entera, + 3 %); "zona"
    # (IMG_9103-<copa>-zona.png) deja fuera de la máscara lo que asoma de las copas de al lado.
    # Cada copa conserva el adorno de la mesa que tapa parte de su pie (frutos rojos, gajo de naranja, chocolate):
    # quitarlo dejaría el pie con un agujero y no se inventa.
    "dragon-rojo": {"foto": "retocadas/recortes/IMG_9103-dragon.jpg", "rotar": -1.3, "aprobada": True, "estilo": "blanco", "modelo": "birefnet", "zona": "retocadas/recortes/IMG_9103-dragon-zona.png", "vaso": [0.580, 0.878]},
    "zumo-naranja": {"foto": "retocadas/recortes/IMG_9103-naranja.jpg", "rotar": 0.8, "aprobada": True, "estilo": "blanco", "modelo": "birefnet", "zona": "retocadas/recortes/IMG_9103-naranja-zona.png", "vaso": [0.468, 0.903]},
    "batido-proteinas-chocolate": {"foto": "retocadas/recortes/IMG_9103-chocolate.jpg", "rotar": 3.0, "aprobada": True, "estilo": "blanco", "modelo": "birefnet", "zona": "retocadas/recortes/IMG_9103-chocolate-zona.png", "vaso": [0.464, 0.914]},
    "zah-zah": {"foto": "retocadas/IMG_9102.jpg", "rotar": 0.4, "aprobada": True, "estilo": "blanco", "modelo": "birefnet", "vaso": [0.528, None]},
    # Junto al té (no es portada de sección): basta con que quepa en la ficha (ancho 0,87), así sale más grande.
    "batidos-cremosos": {"foto": "retocadas/IMG_9098.jpg", "aprobada": True, "estilo": "blanco", "modelo": "birefnet",
                         "ancho": ANCHO_FICHA},
    # retocadas/IMG_9099 (café): no se usa (decisión de Adam).
}
REFERENCIA = "ftor"   # solo nombre (OCUPACION es fija)
OCUPACION = 0.587          # medida en ftor-desayuno-marroqui_cenital_2.jpg (entrega v1; ya no se usa)
# Encuadre (2026-12-10): fotos 5:4, el arco las enseña enteras. El producto llena el 85 % del ancho o el 94 % del alto
# (lo que llegue antes), centrado y sin cortar. Platos: foto original con su fondo; bebidas: fondo blanco.
ASPECTO = 0.8
OBJ_ANCHO, OBJ_ALTO = 0.85, 0.94
OBJ_ALTO_BEBIDA = 0.86   # bebidas: más aire arriba para que la pajita no toque la curva del arco
# Bebidas (2026-12-11): se centra el VASO, no el vaso + los adornos de la mesa (frutos rojos, gajo de naranja, chocolate),
# y la base del vaso queda a la misma altura en todas: BASE_BEBIDA del alto de la foto 5:4. "vaso": [x, base] en fracción
# de la foto (tras el giro): x = eje del vaso (centro del cuerpo, filas 40-70 % de su alto, sin pajita ni adornos);
# base = punto más bajo del pie del vaso (medido por columnas a los lados del adorno). None o sin "vaso": centro y
# borde de abajo de la caja de la máscara (té, batidos cremosos: no hay adornos sueltos). Medido con la máscara de
# preparar(); si cambia la foto o el recorte, volver a medir. Margen: 7 % arriba (pajita lejos de la curva del arco),
# 1,5 % abajo (adornos que bajan del pie) y el ancho OBJ_ANCHO a cada lado del eje.
BASE_BEBIDA, MARGEN_ARRIBA_BEBIDA, MARGEN_ABAJO_BEBIDA = 0.88, 0.07, 0.015


# LEGADO (2026-12-11: la web ya no usa arcos; solo para regenerar las bebidas con alfa). Antes: arco morisco de las fichas ( caja 125 × 100 = la foto 5:4): el producto debe quedar dentro.
ARCO_D = "M2 100L2 58C2 53 0 49 0 40C0 14 14 6 46 4.5C55 4 59.5 2.5 62.5 0C65.5 2.5 70 4 79 4.5C111 6 125 14 125 40C125 49 123 53 123 58L123 100"


def _arco_poligono():
    import re
    d = ARCO_D
    toks = re.findall(r"[MLC]|-?[\d.]+", d)
    pts, i, cmd, cur = [], 0, None, (0.0, 0.0)
    while i < len(toks):
        if toks[i] in "MLC":
            cmd = toks[i]; i += 1
        n = 6 if cmd == "C" else 2
        v = [float(t) for t in toks[i:i + n]]; i += n
        if cmd == "C":
            p0, p1, p2, p3 = np.array(cur), np.array(v[0:2]), np.array(v[2:4]), np.array(v[4:6])
            for t in np.linspace(0, 1, 24)[1:]:
                pts.append(tuple((1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t ** 2 * p2 + t ** 3 * p3))
            cur = tuple(v[4:6])
        else:
            cur = (v[0], v[1]); pts.append(cur)
    return pts


ARCO = _arco_poligono()
MARGEN_ARCO = 0.006     # el producto no toca la línea dorada: 0,6 % del ancho por dentro del arco
CORTE_MAX = 0.002       # fracción del producto que puede quedar fuera del arco (bordes suaves de la máscara)


def _arco_centro():
    """Centro de la superficie del arco (centroide), en fracción de la foto 5:4: ahí va el centro de la comida."""
    from PIL import ImageDraw
    w, h = 1250, 1000
    lz = Image.new("L", (w, h), 0)
    ImageDraw.Draw(lz).polygon([(x * w / 125, y * h / 100) for x, y in ARCO] + [(121 * w / 125, h), (4 * w / 125, h)], fill=1)
    ys, xs = np.nonzero(np.asarray(lz))
    return float(xs.mean() / w), float(ys.mean() / h)


# Regla de Adam (2026-12-11): la COMIDA va en el centro del arco, en horizontal y en vertical, esté donde esté el plato,
# la bandeja o el marco. ARCO_CX ≈ 0,5; ARCO_CY ≈ 0,535 (el arco es más estrecho arriba, su centro queda algo por debajo
# de la mitad de la foto).
ARCO_CX, ARCO_CY = _arco_centro()


def fuera_del_arco(mascara_encuadre):
    """Fracción del producto (máscara ya encuadrada 5:4) que cae fuera del arco (con MARGEN_ARCO). Por abajo el arco
    está abierto: lo que toca el borde de abajo no cuenta (lo corta la foto, no el arco)."""
    from PIL import ImageDraw
    w = 250; h = round(w * ASPECTO)
    m = np.asarray(mascara_encuadre.convert("L").resize((w, h), Image.BILINEAR)) > 128
    if not m.any():
        return 0.0
    lienzo = Image.new("L", (w, h + 20), 0)
    ImageDraw.Draw(lienzo).polygon([(x * w / 125, y * h / 100) for x, y in ARCO] + [(121 * w / 125, h + 20), (4 * w / 125, h + 20)], fill=255)
    dentro = ndimage.binary_erosion(np.asarray(lienzo) > 128, iterations=max(1, round(MARGEN_ARCO * w)))[:h]
    return float((m & ~dentro).sum() / m.sum())


def ampliar(img, m, b, franjas):
    """Amplía la foto por arriba y/o abajo SIN IA y sin tocar el producto: refleja (ida y vuelta) la franja de mesa pegada
    al borde (franjas = {"arriba": px, "abajo": px}: alto de la franja limpia, lejos del producto) y la difumina cada vez
    más lejos del borde (horizontal, como la veta), para que no se vea el patrón repetido. Amplía lo que haga falta para
    que el encuadre 5:4 pueda usar todo el ancho de la foto. Devuelve foto, máscara (ceros en lo ampliado) y caja."""
    W, H = img.size
    falta = max(0, round(W * ASPECTO) - H)
    lados = [k for k in ("arriba", "abajo") if franjas.get(k)]
    if not falta or not lados:
        return img, m, b
    pads = {k: (falta // len(lados) + (falta % len(lados) if k == lados[0] else 0)) for k in lados}
    arr = pe.a_np(img)

    def banda(franja, n, desde_arriba):
        f = arr[:franja] if desde_arriba else arr[H - franja:][::-1]      # franja ordenada desde el borde hacia dentro
        t = np.arange(1, n + 1)
        ciclo = (t - 1) % (2 * franja)
        idx = np.where(ciclo < franja, ciclo, 2 * franja - 1 - ciclo)      # espejo de ida y vuelta
        bnd = f[idx]                                                       # fila t: la más cercana al borde primero
        # difuminado creciente con la distancia al borde (mezcla de versiones cada vez más borrosas)
        sig = [0, 6, 16, 34]
        borrosas = [bnd if s_ == 0 else np.stack([ndimage.gaussian_filter(bnd[..., c], (s_ * 0.8, s_)) for c in range(3)], 2) for s_ in sig]
        pos = np.clip(t / n, 0, 1) * (len(sig) - 1)
        out = np.zeros_like(bnd)
        for k in range(len(sig) - 1):
            w = np.clip(1 - np.abs(pos - k), 0, 1)[:, None, None]
            out += borrosas[k] * w
        w = np.clip(pos - (len(sig) - 2), 0, 1)[:, None, None]
        out += borrosas[-1] * w
        return out if not desde_arriba else out[::-1]                      # arriba: la fila más lejana va primero

    partes = []
    if "arriba" in pads:
        partes.append(banda(franjas["arriba"], pads["arriba"], True))
    partes.append(arr)
    if "abajo" in pads:
        partes.append(banda(franjas["abajo"], pads["abajo"], False))     # fila más cercana al borde, primero
    nueva = pe.a_img(np.clip(np.concatenate(partes, 0), 0, 1))
    arriba = pads.get("arriba", 0)
    mm = Image.new("L", nueva.size, 0)
    mm.paste(m, (0, arriba))
    x0, y0, x1, y1 = b
    return nueva, mm, (x0, y0 + arriba, x1, y1 + arriba)


def encuadre(d, img, m, b, alto_obj, alejar):
    """Encuadre 5:4 de un producto con el zoom alejado `alejar`. Devuelve tam (ancho del encuadre en px de la foto),
    la máscara encuadrada (para comprobar el arco), caja_rel y, en bebidas, el lienzo (lz, mz) para estilo_transparente."""
    x0, y0, x1, y1 = b
    pw, ph = x1 - x0, y1 - y0
    avisos = []
    if d.get("estilo") == "blanco":   # bebida: el lienzo puede ser mayor que la foto (el fondo pasa a transparente)
        v = d.get("vaso") or [None, None]
        ex = v[0] * img.width if v[0] is not None else (x0 + x1) / 2      # eje del vaso
        base = v[1] * img.height if v[1] is not None else y1               # base del vaso
        # Regla de la comida en el centro (2026-12-11): el VASO (desde el borde de arriba, o lo que lleva encima, hasta la
        # base; sin pajita ni adornos de la mesa) va en el centro del arco. Arriba del vaso: primera fila (por debajo de
        # la pajita) con al menos el 45 % del ancho del cuerpo.
        arriba = d.get("_arriba_vaso", y0)
        cv = (arriba + base) / 2                                           # centro del vaso
        # alto de la foto 5:4: que quepan la pajita arriba, los adornos abajo y lo más ancho a cada lado del eje
        alto = max((cv - y0) / (ARCO_CY - MARGEN_ARRIBA_BEBIDA),
                   max(0, y1 - cv) / (1 - ARCO_CY - MARGEN_ABAJO_BEBIDA),
                   2 * max(ex - x0, x1 - ex) / OBJ_ANCHO * ASPECTO) * (1 + alejar)
        lado = int(np.ceil(alto / ASPECTO))
        alto = round(lado * ASPECTO)
        cy = cv + (0.5 - ARCO_CY) * alto                                   # centro del encuadre
        lz, mz = recorte(img, m, (ex, cy, ex, cy), lado)
        fx, fy = round(ex) - lado / 2, round(cy) - alto / 2               # esquina del encuadre en la foto
        return {"tam": lado, "lz": lz, "mz": mz, "avisos": avisos,
                "mascara": mz.crop((0, (lado - alto) // 2, lado, (lado - alto) // 2 + alto)),
                "rel": [(x0 - fx) / lado, (y0 - fy) / alto, (x1 - fx) / lado, (y1 - fy) / alto]}
    # plato: la foto ORIGINAL con su fondo real; solo encuadre (nunca fondo inventado)
    # Comida (regla de Adam, 2026-12-11): caja de la COMIDA (sin plato, bandeja ni marco), en fracción de la foto
    # orientada; su centro va al centro del arco (ARCO_CX, ARCO_CY). Sin "comida": la caja del producto.
    c = d.get("comida")
    fx0, fy0, fx1, fy1 = (c[0] * img.width, c[1] * img.height, c[2] * img.width, c[3] * img.height) if c else b
    fx, fy = (fx0 + fx1) / 2, (fy0 + fy1) / 2
    maximo = min(img.width, img.height / ASPECTO)
    objetivo = max(pw / OBJ_ANCHO, ph / (alto_obj * ASPECTO)) * (1 + alejar)          # el producto entero, como antes
    # el encuadre más grande con la comida en el centro del arco sin salirse de la foto
    centrado = min(fx / ARCO_CX, (img.width - fx) / (1 - ARCO_CX),
                   fy / ARCO_CY / ASPECTO, (img.height - fy) / (1 - ARCO_CY) / ASPECTO)
    # el más pequeño en el que la comida cabe entera (hasta el 95 % del ancho o el 97 % del alto: así se puede acercar
    # para centrarla; si el arco la corta, el bucle de main() aleja el zoom)
    entera = max((fx1 - fx0) / 0.95, (fy1 - fy0) / (0.97 * ASPECTO)) * (1 + alejar)
    cw = max(min(objetivo, centrado), entera)
    if cw > maximo:
        cw = maximo
        avisos.append("la comida no cabe entera al tamaño objetivo: se usa lo máximo que da la foto")
    ch = cw * ASPECTO
    X = min(max(fx - ARCO_CX * cw, 0), img.width - cw)
    Y = min(max(fy - ARCO_CY * ch, 0), img.height - ch)
    rel = [(x0 - X) / cw, (y0 - Y) / ch, (x1 - X) / cw, (y1 - Y) / ch]
    dx, dy = (fx - X) / cw - ARCO_CX, (fy - Y) / ch - ARCO_CY
    if abs(dx) > 0.02 or abs(dy) > 0.02:
        avisos.append(f"comida descentrada {dx:+.1%} en horizontal y {dy:+.1%} en vertical (la foto no da para más)")
    caja_m = m
    if d.get("caja"):   # caja a mano (la máscara no coge todo): para el arco cuenta la caja entera
        from PIL import ImageDraw
        caja_m = Image.new("L", img.size, 0)
        ImageDraw.Draw(caja_m).ellipse(b, fill=255)   # bandeja/plato + tabla: su contorno aproximado
    if c:   # para el arco solo cuenta la comida: el plato o la bandeja pueden quedar cortados
        zona = Image.new("L", img.size, 0)
        zona.paste(255, (round(fx0), round(fy0), round(fx1), round(fy1)))
        caja_m = Image.fromarray(np.minimum(np.asarray(caja_m.convert("L")), np.asarray(zona)))
    return {"tam": round(cw, 1), "X": X, "Y": Y, "rel": rel, "avisos": avisos, "comida_rel": [round(dx + ARCO_CX, 3), round(dy + ARCO_CY, 3)],
            "mascara": caja_m.crop((round(X), round(Y), round(X + cw), round(Y + ch)))}


def mascara(d, img):
    """Máscara (PIL L, tamaño de img) del producto entero con su plato o bandeja. "quitar": cajas [x0, y0, x1, y1]
    en fracción de la foto que se sacan de la máscara (objetos del fondo, nunca comida ni el plato del producto)."""
    m = _mascara(d, img)
    if d.get("zona"):   # máscara de la foto entera (PNG del tamaño de la foto): solo cuenta lo que cae dentro
        z = np.asarray(Image.open(pr.ORIG / d["zona"]).convert("L").resize(img.size, Image.NEAREST))
        m = Image.fromarray(np.minimum(np.asarray(m), z))
    if d.get("quitar"):
        a = np.asarray(m).copy()
        for x0, y0, x1, y1 in d["quitar"]:
            a[round(y0 * a.shape[0]):round(y1 * a.shape[0]), round(x0 * a.shape[1]):round(x1 * a.shape[1])] = 0
        etiquetas, n = ndimage.label(a > 12)      # restos sueltos que deja la caja (motas de lo quitado)
        if n:
            tam = ndimage.sum(np.ones_like(a), etiquetas, range(1, n + 1))
            a[np.isin(etiquetas, [i + 1 for i in range(n) if tam[i] < a.size * 0.003])] = 0
        m = Image.fromarray(a)
    return m


def _mascara(d, img):
    trabajo = pr.a_largo(img, pr.LARGO_TRABAJO)
    if d.get("bandeja"):     # bandeja de madera o plato negro: comida (BiRefNet) + bandeja (GrabCut)
        comida = np.asarray(pr.mascara(d["foto"], d.get("giro", 0), trabajo, {"modelo": "birefnet"}, {}).resize(img.size, Image.BILINEAR)) > 128
        zona = comida | fa.bandeja_grabcut(img, comida)
        zona = ndimage.binary_erosion(zona, iterations=2)
        return Image.fromarray(zona.astype(np.uint8) * 255).filter(ImageFilter.GaussianBlur(1.5))
    m = pr.mascara(d["foto"], d.get("giro", 0), trabajo, {"modelo": d["modelo"], "blanco": d.get("blanco"), "casco": d.get("casco")}, {})
    if d.get("estilo") == "blanco":
        m = alfa_bebida(d, img.size)
    return m.resize(img.size, Image.BILINEAR)


def alfa_bebida(d, tam):
    """Bebidas: alfa SUAVE del modelo (bordes de cristal), sin rellenar huecos (asa de la tetera o de la jarra);
    solo se quitan motas sueltas y se endurece un poco el fundido para que no quede halo del fondo."""
    cache = pr.MASCARAS / f"{Path(d['foto']).stem}-g0-{pr.NATIVO.get(d['modelo'], d['modelo'])}.png"
    a = np.asarray(Image.open(cache).convert("L").resize(tam, Image.BILINEAR)).astype(np.float32) / 255
    etiquetas, n = ndimage.label(a > 0.5)
    tam_p = ndimage.sum(np.ones_like(a), etiquetas, range(1, n + 1))
    grande = np.isin(etiquetas, [i + 1 for i in range(n) if tam_p[i] > a.size * 0.004])
    cerca = ndimage.binary_dilation(grande, iterations=6)
    a = np.where(cerca, a, 0)
    a = np.clip((a - 0.15) / 0.7, 0, 1)                      # corta el velo del fondo y deja el borde suave
    return Image.fromarray((a * 255).round().astype(np.uint8))


def angulo(m):
    """Grados para dejar horizontal el eje largo de la pieza (rectángulo mínimo de la máscara)."""
    a = (np.asarray(m) > 128).astype(np.uint8)
    cnts, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    (_, _), (w, h), ang = cv2.minAreaRect(max(cnts, key=cv2.contourArea))
    if w < h:
        ang -= 90
    return ((ang + 45) % 90) - 45


def arriba_vaso(m, d):
    """Fila de arriba del vaso (o de lo que lleva encima: nata, fruta) sin la pajita: la primera, empezando por
    arriba, cuyo tramo más ancho llega al 45 % del ancho del cuerpo (mediana de las filas del 40-70 % del alto)."""
    a = np.asarray(m) > 128
    ys = np.where(a.any(axis=1))[0]
    y0, y1 = ys.min(), ys.max()
    def ancho(y):
        xs = np.where(a[y])[0]
        if len(xs) < 2:
            return 0
        tramos = np.split(xs, np.where(np.diff(xs) > 3)[0] + 1)
        return max(t[-1] - t[0] for t in tramos)
    cuerpo = np.median([ancho(y) for y in range(int(y0 + 0.4 * (y1 - y0)), int(y0 + 0.7 * (y1 - y0)))])
    for y in range(y0, y1):
        if ancho(y) >= 0.45 * cuerpo:
            return int(y)
    return int(y0)


def caja(m):
    ys, xs = np.where(np.asarray(m) > 128)
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def lado_para(b, ocupacion, ancho_util, margen, corte=False):
    x0, y0, x1, y1 = b
    bw, bh = x1 - x0, y1 - y0
    lado = np.sqrt(bw * bh) / ocupacion
    if not corte:          # que quepa entero (con margen) en la franja visible de la ficha
        lado = max(lado, max(bw / ancho_util, bh / ALTO_FICHA) / (1 - 2 * margen))
    return int(np.ceil(lado))


def recorte(img, m, b, lado):
    cx, cy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
    X, Y = round(cx - lado / 2), round(cy - lado / 2)
    lz, _ = fa.lienzo(img, (X, Y, lado))
    mz = Image.new("L", (lado, lado), 0)
    mz.paste(m, (-X, -Y))
    return lz, mz


def sombra_suelo(mz, lado):
    """Sombra suave bajo una bebida de frente: elipse bajo la base, difuminada."""
    a = np.asarray(mz) > 128
    ys = np.where(a.any(axis=1))[0]
    base = ys.max()
    filas = a[max(0, base - round(lado * 0.02)):base + 1]
    xs = np.where(filas.any(axis=0))[0]
    cx, ancho = (xs.min() + xs.max()) / 2, (xs.max() - xs.min()) * 1.5 + lado * 0.04
    ancho = min(ancho, (xs.max() - xs.min()) + lado * 0.08)   # varios vasos en fila: que la sombra no cruce la foto
    s = Image.new("L", (lado, lado), 0)
    from PIL import ImageDraw
    ImageDraw.Draw(s).ellipse((cx - ancho / 2, base - lado * 0.012, cx + ancho / 2, base + lado * 0.022), fill=255)
    s = np.asarray(s.filter(ImageFilter.GaussianBlur(lado * 0.014))).astype(np.float32) / 255
    contacto = Image.new("L", (lado, lado), 0)
    ImageDraw.Draw(contacto).ellipse((cx - ancho / 2.6, base - lado * 0.005, cx + ancho / 2.6, base + lado * 0.008), fill=255)
    c = np.asarray(contacto.filter(ImageFilter.GaussianBlur(lado * 0.004))).astype(np.float32) / 255
    return np.clip(s * 0.22 + c * 0.25, 0, 0.45)


def aclarar_cristal(arr, a, pie=False):
    """Lo que se ve A TRAVÉS del cristal (pie de la copa, asa) es la pared o la mesa de la foto: si su color se parece
    al del fondo que rodea al producto y apenas tiene saturación de producto, se aclara hacia blanco (como cristal
    sobre fondo blanco). No toca zumo, batido, nata ni fruta: su color está lejos del fondo."""
    borde = ndimage.binary_dilation(a > 0.5, iterations=25) & (a < 0.05)
    fondo = np.median(arr[borde], axis=0)
    dist = np.linalg.norm(arr - fondo, axis=2)
    parecido = np.clip(1 - (dist - 0.06) / 0.10, 0, 1) * (a > 0.05)
    if pie:   # copa con pie: por debajo del líquido todo es cristal (pie y base), que refleja la mesa más oscura
        ys = np.where((a > 0.5).any(axis=1))[0]
        y_pie = ys.max() - round((ys.max() - ys.min()) * 0.18)
        sat = arr.max(axis=2) - arr.min(axis=2)
        en_pie = (np.arange(arr.shape[0])[:, None] >= y_pie) & (a > 0.05) & (sat < 0.45)
        parecido = np.maximum(parecido, ndimage.gaussian_filter(en_pie.astype(np.float32), 2) * 1.0)
    parecido = ndimage.gaussian_filter(parecido, 3)
    lum = arr.mean(axis=2, keepdims=True)
    claro = np.clip(PAPEL * 0.55 + (arr - lum + np.clip(lum * 0.5 + 0.48, 0, 1)) * 0.45, 0, 1)
    return arr * (1 - parecido[..., None] * 0.85) + claro * (parecido[..., None] * 0.85)


def estilo_blanco(lz, mz, cenital, pie=False, enfoque=True):
    lado = lz.size[0]
    a = np.asarray(mz).astype(np.float32) / 255
    if cenital:   # vista desde arriba: sombra de contacto como en D, más suave
        s = pr.sombras(mz, lado / 1200) * 0.45
    else:
        s = sombra_suelo(mz, lado)
    arr = pe.a_np(lz)
    if not cenital:
        arr = aclarar_cristal(arr, a, pie)
    prod = arr if RETOQUE else pm.tono(np.clip(arr * pm.ganancia(arr, a > 0.5, fuerza=0.6), 0, 1))
    fondo = BLANCO * (1 - s[..., None] * 0.55)
    out = prod * a[..., None] + fondo * (1 - a[..., None])
    return pm.enfocar(pe.a_img(out)) if enfoque else pe.a_img(out)


def descontaminar(arr, a):
    """Borde suave del vaso: quita el color del fondo de la foto que queda mezclado en los píxeles de alfa intermedio
    (si no, sobre el crema sale un halo claro). Fondo local B = media de los píxeles de fondo cercanos (convolución
    normalizada); color limpio F = (I - (1 - a) B) / a."""
    fondo = (a < 0.02) & ndimage.binary_dilation(a > 0.02, iterations=40)
    sig = max(4, arr.shape[0] / 150)
    peso = ndimage.gaussian_filter(fondo.astype(np.float32), sig)
    B = np.stack([ndimage.gaussian_filter(arr[..., c] * fondo, sig) for c in range(3)], axis=2) / np.maximum(peso, 1e-4)[..., None]
    lejos = peso < 1e-3                                   # sin fondo cerca: se usa la mediana del fondo
    if lejos.any() and fondo.any():
        B[lejos] = np.median(arr[fondo], axis=0)
    F = (arr - (1 - a[..., None]) * B) / np.maximum(a, 0.05)[..., None]
    borde = ((a > 0.02) & (a < 0.98))[..., None]
    return np.where(borde, np.clip(F, 0, 1), arr)


def estilo_transparente(lz, mz, cenital, pie=False, enfoque=True):
    """Bebida sobre fondo transparente (RGBA): el vaso con su alfa suave y la sombra suave como capa oscura con alfa."""
    lado = lz.size[0]
    a = np.asarray(mz).astype(np.float32) / 255
    s = pr.sombras(mz, lado / 1200) * 0.45 if cenital else sombra_suelo(mz, lado)
    arr = pe.a_np(lz)
    arr = descontaminar(arr, a)
    if not cenital:
        arr = aclarar_cristal(arr, a, pie)
    prod = arr if RETOQUE else pm.tono(np.clip(arr * pm.ganancia(arr, a > 0.5, fuerza=0.6), 0, 1))
    if enfoque:
        prod = pe.a_np(pm.enfocar(pe.a_img(prod)))
    k = s * 0.55                                           # = cuánto oscurecía la sombra el fondo blanco de antes
    A = a + k * (1 - a)
    C = (prod * a[..., None] + SOMBRA * (k * (1 - a))[..., None]) / np.maximum(A, 1e-4)[..., None]
    rgba = np.concatenate([np.clip(C, 0, 1), A[..., None]], axis=2)
    return Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")


def estilo_d(img, m, enfoque=True):
    """Estilo D con el producto ya retocado: la madera y su sombra pasan por el tono de siempre (igual que antes);
    el producto no, porque ya lleva el retoque de Jana."""
    if not RETOQUE:
        return pr.estilo_d(img, m)
    w, h = img.size
    alfa = m.resize((w, h), Image.BILINEAR)
    s = pr.sombras(alfa, min(w, h) / 1200)[..., None]
    fondo = pm.tono(pr.madera(w, h) * (1 - s * 0.62))
    a = (np.asarray(alfa).astype(np.float32) / 255)[..., None]
    out = pe.a_img(pe.a_np(img) * a + fondo * (1 - a))
    return pm.enfocar(out) if enfoque else out


def preparar(d):
    """Foto a LARGO px, máscara y caja del producto (enderezados si hace falta)."""
    img = pr.a_largo(pr.abrir(d["foto"], d.get("giro", 0)), LARGO)
    m = mascara(d, img)                     # la máscara se calcula sobre la foto sin retocar
    if RETOQUE and not d.get("aprobada"):    # ganancia (mismo blanco de partida) y retoque de Jana, antes del recorte
        arr = pe.a_np(img)
        zona = np.asarray(m.resize(img.size)) > 128
        g = pm.ganancia(arr, zona, fuerza=0.6 if d.get("estilo") == "blanco" else 0.7)
        img = retoque.aplicar(pe.a_img(np.clip(arr * g, 0, 1)))
    giro = 0.0
    if d.get("enderezar") == "auto" and d.get("estilo") == "blanco":   # platos: nunca (el giro dejaría esquinas sin foto)
        giro = angulo(m)
        img = img.rotate(giro, Image.BICUBIC, expand=True, fillcolor=(128, 128, 128))
        m = m.rotate(giro, Image.BILINEAR, expand=True, fillcolor=0)
    if d.get("rotar"):   # giro pequeño (grados, + = a la izquierda): endereza el vaso o alinea la cuadrícula
        giro = d["rotar"]
        W0, H0 = img.size
        img = img.rotate(giro, Image.BICUBIC, expand=True, fillcolor=(128, 128, 128))
        m = m.rotate(giro, Image.BILINEAR, expand=True, fillcolor=0)
        if d.get("estilo") == "blanco":
            if d.get("vaso"):   # el eje y la base medidos en la foto sin girar pasan a la foto girada
                d["vaso"] = [None if v is None else v for v in _girar_punto(d["vaso"], (W0, H0), img.size, giro)]
        else:   # plato: solo el rectángulo que queda entero dentro de la foto girada (nunca esquinas sin foto)
            w, h = _rect_interior(W0, H0, np.radians(giro))
            X, Y = (img.width - w) / 2, (img.height - h) / 2
            img = img.crop((round(X), round(Y), round(X + w), round(Y + h)))
            m = m.crop((round(X), round(Y), round(X + w), round(Y + h)))
    return img, m, caja(m), giro


def _girar_punto(v, tam0, tam1, grados):
    """[x, y] en fracción de la foto sin girar → fracción de la foto girada (PIL rotate con expand, + = a la izquierda)."""
    W0, H0 = tam0
    W1, H1 = tam1
    x = (v[0] if v[0] is not None else 0.5) * W0 - W0 / 2
    y = (v[1] if v[1] is not None else 0.5) * H0 - H0 / 2
    t = np.radians(grados)
    xr = x * np.cos(t) + y * np.sin(t)
    yr = -x * np.sin(t) + y * np.cos(t)
    return [None if v[0] is None else (xr + W1 / 2) / W1, None if v[1] is None else (yr + H1 / 2) / H1]


def _rect_interior(w, h, t):
    """Mayor rectángulo con los lados horizontales que cabe en un rectángulo w×h girado t radianes."""
    t = abs(t)
    largo, corto = (w, h) if w >= h else (h, w)
    sin, cos = np.sin(t), np.cos(t)
    if corto <= 2 * sin * cos * largo or abs(sin - cos) < 1e-10:
        x = 0.5 * corto
        wr, hr = (x / sin, x / cos) if w >= h else (x / cos, x / sin)
    else:
        c2 = cos * cos - sin * sin
        wr, hr = (w * cos - h * sin) / c2, (h * cos - w * sin) / c2
    return int(wr) - 2, int(hr) - 2


def main():
    solo = set(sys.argv[sys.argv.index("--solo") + 1].split(",")) if "--solo" in sys.argv else None
    SALIDA.mkdir(parents=True, exist_ok=True)
    # Todas usan la franja más estrecha (portada de sección, 3:4): así cualquier plato puede ser portada.
    ancho = ANCHO_PORTADA
    # Ocupación fija: la medida en Ftor cenital (entrega v1). Así cambiar la foto de Ftor no cambia el tamaño de las demás.
    ocupacion = OCUPACION
    print(f"ocupación de referencia ({REFERENCIA}, fija): {ocupacion:.3f}")
    informe = {}
    for id_, d in DECISIONES.items():
        if solo and id_ not in solo:
            continue
        d = dict(d)                     # preparar() puede pasar "vaso" a la foto girada: no tocar DECISIONES
        img, m, b, _ = preparar(d)
        if d.get("estilo") == "blanco":
            d["_arriba_vaso"] = arriba_vaso(m, d)
        if d.get("ampliar"):   # mesa ampliada por reflejo (sin IA), solo donde la franja del borde es mesa
            img, m, b = ampliar(img, m, b, d["ampliar"])
        if d.get("caja"):   # caja del producto a mano (fracción de la foto), cuando la máscara no coge todo
            c = d["caja"]
            b = (round(c[0] * img.width), round(c[1] * img.height), round(c[2] * img.width), round(c[3] * img.height))
        x0, y0, x1, y1 = b
        pw, ph = x1 - x0, y1 - y0
        bebida = d.get("estilo") == "blanco"
        toca = bool(x0 <= 3 or y0 <= 3 or x1 >= img.width - 3 or y1 >= img.height - 3)
        avisos = ["el producto toca el borde de la foto original"] if toca else []
        # Encuadre 5:4 (lo que enseña el arco): el producto llena OBJ_ANCHO del ancho o OBJ_ALTO del alto.
        alto_obj = OBJ_ALTO_BEBIDA if d.get("estilo") == "blanco" else OBJ_ALTO
        # Arco morisco: si corta el producto, se aleja el zoom de 2 en 2 % (hasta +40 %, o lo que dé la foto).
        extra, corte, anterior = 0.0, 0.0, None
        while True:
            geo = encuadre(d, img, m, b, alto_obj, d.get("alejar", 0) + extra)
            corte = fuera_del_arco(geo["mascara"])
            if geo["tam"] == anterior:   # la foto ya no da para alejar más: el paso anterior era el último útil
                extra -= 0.02
                break
            if corte <= CORTE_MAX or extra >= 0.4:
                break
            anterior = geo["tam"]
            extra += 0.02
        if extra:
            avisos.append(f"alejado {extra:.0%} para que quepa en el arco")
        if corte > CORTE_MAX:
            avisos.append(f"el arco corta el {corte:.1%} del producto (la foto no da para más)")
        avisos += geo["avisos"]
        if bebida:
            lado, alto = geo["tam"], round(geo["tam"] * ASPECTO)
            cuadro = estilo_transparente(geo["lz"], geo["mz"], d.get("cenital"), d.get("pie", False), not d.get("aprobada"))
            final = cuadro.crop((0, (lado - alto) // 2, lado, (lado - alto) // 2 + alto))
        else:
            X, Y, cw = geo["X"], geo["Y"], geo["tam"]
            final = img.crop((round(X), round(Y), round(X + cw), round(Y + cw * ASPECTO)))
        rel = geo["rel"]
        final = final.resize((LADO_FINAL, round(LADO_FINAL * ASPECTO)), Image.LANCZOS)
        if final.mode == "RGBA":   # bebida con fondo transparente: PNG (procesar-fotos lo prefiere al JPG)
            final.save(SALIDA / f"{id_}.png")
            (SALIDA / f"{id_}.jpg").unlink(missing_ok=True)
        else:
            final.save(SALIDA / f"{id_}.jpg", quality=92)
            (SALIDA / f"{id_}.png").unlink(missing_ok=True)
        ancho_p, alto_p = rel[2] - rel[0], rel[3] - rel[1]
        informe[id_] = {**d, "estado": "ok", "estilo": "blanco" if bebida else "original", "aspecto": ASPECTO,
                        "caja_rel": [round(v, 4) for v in rel], "comida_rel": geo.get("comida_rel"), "toca_borde_foto": toca, "avisos": avisos}
        print(f"✓ {id_}: {'blanco' if bebida else 'original'} · ancho {ancho_p:.0%} · alto {alto_p:.0%}" +
              "".join(f" · {a}" for a in avisos), flush=True)
    f = SALIDA / "decisiones.json"
    previo = json.loads(f.read_text()) if f.exists() and solo else {}
    previo = {k: v for k, v in previo.items() if k in DECISIONES}
    previo.update(informe)
    f.write_text(json.dumps(previo, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
