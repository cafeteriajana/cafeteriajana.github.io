"""Retoque de color de Jana: el aspecto del par de referencia (fotos-originales/referencia/) SIN IA generativa.

Uso:  .venv/bin/python scripts/retoque.py            ajusta la transformación con el par de referencia y la guarda
      (lo usa scripts/fotos-v1.py: retoque.aplicar(img) antes del recorte y del fondo)

Qué se copia y qué no: SOLO color, luz y nitidez. Es una transformación determinista píxel a píxel (LUT 3D + máscara
de enfoque): no inventa ni mueve nada; la textura que la IA cambió en la referencia (el papel) se ignora porque el
ajuste se hace sobre las dos imágenes suavizadas y la LUT es una media por color.

Pasos del ajuste:
  1. Alinea la original con la retocada (tamaño distinto y un ligero recorte): escala + ECC afín de OpenCV.
  2. Ajusta un modelo de color suave (polinomio de grado 3 en RGB, mínimos cuadrados con repesado robusto) sobre las
     dos imágenes suavizadas, y lo convierte en una LUT 3D de 33³ (scripts/retoque-jana.cube). Donde no hay datos de
     la referencia (colores que no salen en ella) la LUT tiende a la identidad.
  3. Protecciones: los blancos no se queman (hombro suave por encima de BLANCO_MAX) y los rojos no se pasan (croma
     limitado a CROMA_MAX en Lab).
  4. Nitidez: máscara de enfoque (radio y cantidad medidos en la referencia), en scripts/retoque-jana.json.
  5. Comprueba: aplica todo a la original alineada y mide la diferencia media de color (ΔE76 en Lab) con la retocada.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from skimage import color

RAIZ = Path(__file__).resolve().parent.parent
REF = RAIZ / "fotos-originales" / "referencia"
CUBE = Path(__file__).with_name("retoque-jana.cube")
PARAMS = Path(__file__).with_name("retoque-jana.json")
N = 33                  # LUT 33³
BLANCO_MAX = 0.94       # por encima, hombro suave hasta 1 (no se queman platos ni blancos)
SUAVIZADO = 1.0         # suavizado de la LUT por cubos (en celdas): más, más general; menos, más pegada a la referencia
CROMA_MAX = 78          # croma Lab máximo tras el retoque (rojos de remolacha, tomate)


# ---------- utilidades ----------
def a_np(img):
    return np.asarray(img.convert("RGB")).astype(np.float32) / 255


def a_img(a):
    return Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8))


def alinear(A, B):
    """A (original) a la geometría de B (retocada): escala + ECC afín. Devuelve A alineada y la correlación."""
    h, w = B.shape[:2]
    A2 = cv2.resize(A, (w, h), interpolation=cv2.INTER_AREA)
    def gris(x):
        g = cv2.GaussianBlur(cv2.cvtColor(x, cv2.COLOR_RGB2GRAY), (0, 0), 2)
        return (g - g.mean()) / g.std()
    W = np.eye(2, 3, dtype=np.float32)
    cc, W = cv2.findTransformECC(gris(B), gris(A2), W, cv2.MOTION_AFFINE,
                                 (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-7), None, 5)
    Aw = cv2.warpAffine(A2, W, (w, h), flags=cv2.INTER_LINEAR + cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REFLECT)
    borde = int(0.02 * w)               # fuera los bordes (el reflejo del warp y el recorte)
    return Aw[borde:-borde, borde:-borde], B[borde:-borde, borde:-borde], float(cc)


def curva(xc, yc, n=64):
    """Curva tonal monótona de un canal (media de la retocada por tramo de la original), extendida a 0 y 1."""
    tramos = np.clip((xc * n).astype(int), 0, n - 1)
    cuenta = np.bincount(tramos, minlength=n)
    media = np.bincount(tramos, yc, minlength=n) / np.maximum(cuenta, 1)
    centros = (np.arange(n) + 0.5) / n
    ok = cuenta > 200
    xs = np.concatenate([[0], centros[ok], [1]])
    ys = np.concatenate([[0], np.maximum.accumulate(media[ok]), [1]])
    ys = np.maximum.accumulate(ys)
    return lambda v: np.interp(v, xs, ys)


def terminos(x):
    """Polinomio de grado 3 en RGB (20 términos)."""
    r, g, b = x[:, 0], x[:, 1], x[:, 2]
    t = [np.ones_like(r), r, g, b, r * r, g * g, b * b, r * g, r * b, g * b,
         r ** 3, g ** 3, b ** 3, r * r * g, r * r * b, g * g * r, g * g * b, b * b * r, b * b * g, r * g * b]
    return np.stack(t, axis=1)


def proteger(rgb):
    """Blancos con hombro suave (nada llega a 1 de golpe) y croma limitado (rojos que no se pasan)."""
    lab = color.rgb2lab(np.clip(rgb, 0, 1))
    c = np.hypot(lab[..., 1], lab[..., 2])
    f = np.where(c > CROMA_MAX, CROMA_MAX / np.maximum(c, 1e-6), 1)
    lab[..., 1] *= f
    lab[..., 2] *= f
    rgb = color.lab2rgb(lab)
    k = BLANCO_MAX                       # hombro sobre el canal mayor y los tres por igual: el blanco no cambia de tono
    m = np.max(rgb, axis=-1, keepdims=True)
    hombro = k + (1 - k) * np.tanh((m - k) / (1 - k))
    return np.where(m > k, rgb * hombro / np.maximum(m, 1e-6), rgb)


# ---------- LUT ----------
def leer_cube(ruta=CUBE):
    filas = [l.split() for l in ruta.read_text().splitlines() if l and l[0] in "0123456789.-"]
    n = round(len(filas) ** (1 / 3))
    return np.array(filas, np.float32).reshape(n, n, n, 3)       # [b][g][r] (R varía más rápido)


def escribir_cube(lut, ruta=CUBE, titulo="Retoque Jana"):
    n = lut.shape[0]
    with open(ruta, "w") as f:
        f.write(f'TITLE "{titulo}"\n# Solo color y luz (sin IA generativa). Generado por scripts/retoque.py\n')
        f.write(f"LUT_3D_SIZE {n}\nDOMAIN_MIN 0.0 0.0 0.0\nDOMAIN_MAX 1.0 1.0 1.0\n")
        for bi in range(n):
            for gi in range(n):
                for ri in range(n):
                    f.write("%.6f %.6f %.6f\n" % tuple(lut[bi, gi, ri]))


def aplicar_lut(a, lut):
    """Interpolación trilineal de la LUT [b][g][r] sobre a (H×W×3, 0-1)."""
    n = lut.shape[0]
    x = np.clip(a, 0, 1) * (n - 1)
    i0 = np.clip(np.floor(x).astype(int), 0, n - 2)
    f = x - i0
    r0, g0, b0 = i0[..., 0], i0[..., 1], i0[..., 2]
    fr, fg, fb = f[..., :1], f[..., 1:2], f[..., 2:]
    out = 0
    for db in (0, 1):
        for dg in (0, 1):
            for dr in (0, 1):
                w = (fr if dr else 1 - fr) * (fg if dg else 1 - fg) * (fb if db else 1 - fb)
                out = out + w * lut[b0 + db, g0 + dg, r0 + dr]
    return out


def enfocar(a, radio, cantidad):
    """Máscara de enfoque en luminancia (no cambia el color)."""
    if cantidad <= 0:
        return a
    lum = a @ np.array([0.299, 0.587, 0.114], np.float32)
    detalle = lum - cv2.GaussianBlur(lum, (0, 0), radio)
    return np.clip(a + cantidad * detalle[..., None], 0, 1)


# ---------- aplicar (lo usa fotos-v1.py) ----------
_cache = {}


def aplicar(img):
    """PIL RGB → PIL RGB con el retoque de Jana (LUT + nitidez escalada al tamaño de la foto)."""
    if "lut" not in _cache:
        _cache["lut"] = leer_cube()
        _cache["p"] = json.loads(PARAMS.read_text())
    p = _cache["p"]["nitidez"]
    a = aplicar_lut(a_np(img), _cache["lut"])
    a = enfocar(a, p["radio_rel"] * max(img.size), p["cantidad"])
    return a_img(a)


# ---------- ajuste ----------
def medir(A, B):
    """Cambios de la referencia, para el informe: exposición, contraste, temperatura, saturación por tono."""
    A, B = np.clip(A, 0, 1).astype(np.float32), np.clip(B, 0, 1).astype(np.float32)
    la, lb = color.rgb2lab(A), color.rgb2lab(B)
    ha, hb = cv2.cvtColor(A, cv2.COLOR_RGB2HSV), cv2.cvtColor(B, cv2.COLOR_RGB2HSV)
    tono = ha[..., 0]   # 0-360
    def sat(mask):
        return round(float(hb[..., 1][mask].mean() / max(ha[..., 1][mask].mean(), 1e-6)), 3)
    vivo = ha[..., 1] > 0.15
    curvas = {c: [round(float(np.quantile(B[..., i], q)), 3) for q in (0.05, 0.25, 0.5, 0.75, 0.95)]
              for i, c in enumerate("RGB")}
    curvas_antes = {c: [round(float(np.quantile(A[..., i], q)), 3) for q in (0.05, 0.25, 0.5, 0.75, 0.95)]
                    for i, c in enumerate("RGB")}
    return {
        "exposicion_L": round(float(lb[..., 0].mean() - la[..., 0].mean()), 2),
        "contraste_L_desv": [round(float(la[..., 0].std()), 2), round(float(lb[..., 0].std()), 2)],
        "temperatura_b": round(float(lb[..., 2].mean() - la[..., 2].mean()), 2),
        "tinte_a": round(float(lb[..., 1].mean() - la[..., 1].mean()), 2),
        "saturacion": {"rojos": sat(vivo & ((tono < 20) | (tono > 330))), "naranjas": sat(vivo & (tono >= 20) & (tono < 45)),
                       "amarillos": sat(vivo & (tono >= 45) & (tono < 70)), "verdes": sat(vivo & (tono >= 70) & (tono < 170)),
                       "poco_saturados": sat(~vivo)},
        "curvas_cuantiles_5_25_50_75_95": {"antes": curvas_antes, "despues": curvas},
    }


def ajustar():
    A = a_np(Image.open(REF / "referencia-original.png"))
    B = a_np(Image.open(REF / "referencia-retocada.png"))
    Aw, Bw, cc = alinear(A, B)
    # color: sobre las dos suavizadas (fuera textura y nitidez)
    As, Bs = cv2.GaussianBlur(Aw, (0, 0), 2.5), cv2.GaussianBlur(Bw, (0, 0), 2.5)
    x, y = As[::3, ::3].reshape(-1, 3), Bs[::3, ::3].reshape(-1, 3)
    X = terminos(x)
    peso = np.ones(len(x))
    for _ in range(5):                   # repesado robusto: lo que la IA cambió de verdad pesa menos
        Wq = np.sqrt(peso)[:, None]
        coef, *_ = np.linalg.lstsq(X * Wq, y * Wq, rcond=None)
        res = np.linalg.norm(X @ coef - y, axis=1)
        s = np.median(res) * 1.4826 + 1e-6
        peso = 1 / np.maximum(1, res / (2.5 * s))
    # LUT en tres capas: (1) curvas por canal (base segura para colores que no salen en la referencia),
    # (2) polinomio donde hay datos cerca, (3) media por cubo donde hay muchos datos.
    g = np.linspace(0, 1, N, dtype=np.float32)
    bb, gg, rr = np.meshgrid(g, g, g, indexing="ij")
    rejilla = np.stack([rr, gg, bb], -1).reshape(-1, 3)
    base = np.stack([curva(x[:, c], y[:, c])(rejilla[:, c]) for c in range(3)], 1)
    from scipy.spatial import cKDTree
    from scipy.ndimage import gaussian_filter
    dist, _ = cKDTree(x[::7]).query(rejilla, k=1)
    conf_poly = np.clip(1 - (dist - 0.05) / 0.12, 0, 1)[:, None]
    capa = (terminos(rejilla) @ coef) * conf_poly + base * (1 - conf_poly)
    xa, ya = As.reshape(-1, 3), Bs.reshape(-1, 3)
    idx = np.clip(np.round(xa * (N - 1)).astype(int), 0, N - 1)
    suma = np.zeros((N, N, N, 3)); cuenta = np.zeros((N, N, N))
    np.add.at(suma, (idx[:, 2], idx[:, 1], idx[:, 0]), ya - xa)
    np.add.at(cuenta, (idx[:, 2], idx[:, 1], idx[:, 0]), 1)
    suma = np.stack([gaussian_filter(suma[..., k], SUAVIZADO) for k in range(3)], -1)
    cuenta = gaussian_filter(cuenta, SUAVIZADO)
    cubo = (rejilla.reshape(N, N, N, 3) + suma / np.maximum(cuenta, 1e-9)[..., None]).reshape(-1, 3)
    conf_cubo = (cuenta / (cuenta + 60)).reshape(-1, 1)
    lut = proteger((cubo * conf_cubo + capa * (1 - conf_cubo)).reshape(N, N, N, 3)).astype(np.float32)
    # nitidez: la máscara de enfoque que mejor lleva el detalle de la original al de la retocada
    LA = aplicar_lut(Aw, lut) @ np.array([0.299, 0.587, 0.114], np.float32)
    LB = Bw @ np.array([0.299, 0.587, 0.114], np.float32)
    mejor = (1e9, 1.0, 0.0)
    for radio in (0.8, 1.2, 1.6, 2.2, 3.0, 6.0, 12.0, 24.0):
        da = LA - cv2.GaussianBlur(LA, (0, 0), radio)
        db = LB - cv2.GaussianBlur(LB, (0, 0), radio)
        k = float((da * db).sum() / (da * da).sum()) - 1           # B ≈ A + k·detalle(A)
        k = float(np.clip(k, 0, 1.2))
        err = float(((da * (1 + k) - db) ** 2).mean())
        if err < mejor[0]:
            mejor = (err, radio, k)
    _, radio, cantidad = mejor
    cantidad = round(min(cantidad, 0.8), 3)                       # tope: sin halos
    params = {"nitidez": {"radio_rel": radio / max(Bw.shape[:2]), "radio_px_referencia": radio, "cantidad": cantidad},
              "blanco_max": BLANCO_MAX, "croma_max": CROMA_MAX}
    escribir_cube(lut)
    # comprobación: ΔE76 medio antes y después, sobre las dos suavizadas un poco (la textura del papel no cuenta)
    R = enfocar(aplicar_lut(Aw, lut), radio, cantidad).astype(np.float32)
    def de(p, q):
        return float(np.linalg.norm(color.rgb2lab(cv2.GaussianBlur(p, (0, 0), 1.5)) -
                                    color.rgb2lab(cv2.GaussianBlur(q, (0, 0), 1.5)), axis=2).mean())
    params["comprobacion"] = {"ecc": round(cc, 3), "dE_original_vs_retocada": round(de(Aw, Bw), 2),
                              "dE_transformada_vs_retocada": round(de(R, Bw), 2),
                              "dE_transformada_p90": round(float(np.percentile(np.linalg.norm(
                                  color.rgb2lab(cv2.GaussianBlur(R, (0, 0), 1.5)) - color.rgb2lab(cv2.GaussianBlur(Bw, (0, 0), 1.5)), axis=2), 90)), 2)}
    params["medidas_referencia"] = medir(Aw, Bw)
    params["medidas_transformada"] = medir(Aw, R)
    PARAMS.write_text(json.dumps(params, ensure_ascii=False, indent=1))
    a_img(R).save(REF / "referencia-transformada.png")
    print(json.dumps(params["comprobacion"], ensure_ascii=False))
    print(json.dumps({k: params["medidas_referencia"][k] for k in ("exposicion_L", "contraste_L_desv", "temperatura_b", "tinte_a", "saturacion")}, ensure_ascii=False))
    print(json.dumps({k: params["medidas_transformada"][k] for k in ("exposicion_L", "contraste_L_desv", "temperatura_b", "tinte_a", "saturacion")}, ensure_ascii=False))
    print("nitidez", params["nitidez"])


if __name__ == "__main__":
    ajustar()
