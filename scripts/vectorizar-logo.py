"""Vectoriza el logo de Jana (foto del rótulo, fotos-originales/logo/LOGOJANA.jpg) a img/logo-jana.svg en negro, sin el lema de abajo.
Uso: .venv/bin/python -I scripts/vectorizar-logo.py fotos-originales/logo/LOGOJANA.jpg img/logo-jana.svg <previa.png>
Trazado propio (OpenCV): máscara por color, relleno de brillos, contorno suavizado. Es una foto, no el archivo del diseñador:
si llega el logo original en vector, usar ese."""
import sys, numpy as np, cv2
from scipy import ndimage
im = cv2.imread(sys.argv[1]); salida = sys.argv[2]; previa = sys.argv[3]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
m = ((hsv[..., 2] < 150) | (hsv[..., 1] > 110))
H, W = m.shape
lab, n = ndimage.label(m)
# fuera el lema de abajo: componentes cuyo centro está por debajo del pie de las letras
cort = int(H * 0.775)
keep = np.zeros(n + 1, bool)
for i, sl in enumerate(ndimage.find_objects(lab), 1):
    area = (lab[sl] == i).sum()
    cy = (sl[0].start + sl[0].stop) / 2
    if area > 150 and cy < cort: keep[i] = True
m = keep[lab]
# agujeros pequeños (brillos del dorado) se rellenan; los huecos de verdad (A, asa, grano) se quedan
hoyos, nh = ndimage.label(~m)
tam = ndimage.sum(np.ones_like(m), hoyos, range(nh + 1))
borde = set(np.unique(np.concatenate([hoyos[0], hoyos[-1], hoyos[:, 0], hoyos[:, -1]])))
for i in range(1, nh + 1):
    if i not in borde and tam[i] < 400: m[hoyos == i] = True
m = ndimage.binary_opening(m, iterations=1)
disco = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, disco(2))
# la J (a la izquierda) tiene brillos del dorado que muerden el borde: cierre más grande solo ahí
xj = int(W * 0.3)
# brillos quemados del dorado = mismo color que el halo: el palo de la J es recto, se cierra en vertical solo ahí
zona = (slice(360, 645), slice(375, 452))   # solo el palo de la J (píxeles de la foto original)
m[zona] = cv2.morphologyEx(np.ascontiguousarray(m[zona]), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (1, 201)))
m[:, :xj] = cv2.morphologyEx(np.ascontiguousarray(m[:, :xj]), cv2.MORPH_CLOSE, disco(8))
m = m.astype(bool)
# bordes suaves: x4, desenfoque, umbral
k = 4
g = cv2.resize(m.astype(np.float32), (W * k, H * k), interpolation=cv2.INTER_LINEAR)
g = cv2.GaussianBlur(g, (0, 0), 3.0 * k / 2)
b = (g > 0.5).astype(np.uint8)
ys, xs = np.nonzero(b); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
cs, jer = cv2.findContours(b, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
d = []
for c in cs:
    if cv2.contourArea(c) < 40 * k * k: continue
    c = c[:, 0, :].astype(float)
    # suavizado a lo largo del contorno (cerrado): quita la escalera de píxeles
    sx = ndimage.gaussian_filter1d(c[:, 0], 1.5 * k, mode="wrap"); sy = ndimage.gaussian_filter1d(c[:, 1], 1.5 * k, mode="wrap")
    a = cv2.approxPolyDP(np.stack([sx, sy], 1).astype(np.float32)[:, None, :], 0.25 * k, True)[:, 0, :]
    P = [((x - x0) / k, (y - y0) / k) for x, y in a]
    d.append("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in P) + "Z")

w, h = (x1 - x0) / k, (y1 - y0) / k
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}">'
       f'<path fill="#000" fill-rule="evenodd" d="{"".join(d)}"/></svg>\n')
open(salida, "w").write(svg)
cv2.imwrite(previa, 255 - b[y0:y1, x0:x1] * 255)
print("x0 y0", x0 // k, y0 // k, "contornos", len(d), "tamaño", round(w), round(h), "bytes", len(svg))
