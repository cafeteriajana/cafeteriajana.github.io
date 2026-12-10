"""Amplía SOLO la mesa (outpainting con IOPaint + LaMa) en las fotos donde el producto no cabe en el cuadrado con margen.

Uso:  .venv/bin/python scripts/ampliar-mesa.py         (usa .venv-iopaint/bin/iopaint para LaMa)
Salida: fotos-originales/ampliadas/<foto>.ampliada.jpg + informe.json (no se sube). preparar-revision.py las añade
como candidatas ("ampliada") en la herramienta de revisión.

REGLA ESTRICTA: la IA no inventa ni modifica comida ni el plato. Solo rellena zonas nuevas que están lejos del producto:
  - Si el producto (máscara de BiRefNet/rembg, la misma del estilo D) toca el borde de la foto, completarlo sería
    inventar plato o comida → "repetir".
  - La zona que rellena LaMa no puede acercarse a menos de DISTANCIA px del producto; si hiciera falta → "repetir".
  - Cada borde de la foto que se amplía tiene que ser SOLO mesa (color de la mesa en toda la franja), porque algunos
    platos (los negros) no entran en ninguna máscara. Si en la franja hay plato o comida → "repetir".
  - Fuera de la zona nueva la foto queda idéntica: se comprueba píxel a píxel después de LaMa (si no, "repetir").
"""
import importlib.util
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

_spec = importlib.util.spec_from_file_location("pr", Path(__file__).with_name("preparar-revision.py"))
pr = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(pr)

RAIZ = pr.RAIZ
SALIDA = pr.ORIG / "ampliadas"
IOPAINT = RAIZ / ".venv-iopaint" / "bin" / "iopaint"
PRODUCTOS = ["desayuno-beldi", "bikini", "roll-nutella-pistacho", "magdalenas"]
LARGO = 2400          # mismo tamaño que las fotos con estilo
DISTANCIA = 40        # px (a 2400) mínimos entre lo que se rellena y el producto
SOLAPE = 8            # px que LaMa puede retocar dentro de la foto para que no se note la costura (siempre lejos del producto)


def preparar(archivo, cfg, giro):
    img = pr.a_largo(pr.abrir(archivo, giro), LARGO)
    trabajo = pr.a_largo(img, pr.LARGO_TRABAJO)
    m = pr.mascara(archivo, giro, trabajo, cfg, {}).resize(img.size, Image.BILINEAR)
    sujeto = np.asarray(m) > 128
    w, h = img.size
    filas, cols = np.where(sujeto.any(axis=1))[0], np.where(sujeto.any(axis=0))[0]
    y0, y1, x0, x1 = filas[0], filas[-1] + 1, cols[0], cols[-1] + 1
    borde = round(min(w, h) * 0.006)
    if x0 <= borde or y0 <= borde or x1 >= w - borde or y1 >= h - borde:
        return None, {"estado": "repetir", "motivo": "el plato o la comida salen cortados en la foto: completarlos sería inventar"}
    lado = int(np.ceil(max(x1 - x0, y1 - y0) / (1 - 2 * pr.MARGEN)))
    if lado <= min(w, h):
        return None, {"estado": "no hace falta", "motivo": "ya cabe con margen sin ampliar"}
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    ox, oy = round(lado / 2 - cx), round(lado / 2 - cy)             # posición de la foto dentro del lienzo nuevo
    # Bordes que se amplían: la franja de la foto pegada a ellos tiene que ser toda mesa.
    # Mesa = tono medio de la foto; se compara por separado la luz (un plato negro es muy oscuro) y el tono
    # (cromaticidad: la comida tiene otro color), para que los cambios de luz sobre la mesa o la pared no cuenten.
    a = np.asarray(img).astype(np.float32) / 255
    lum = a.mean(axis=2)
    mesa = np.median(a[(lum > np.percentile(lum, 30)) & (lum < np.percentile(lum, 70))], axis=0)
    croma_mesa = mesa / mesa.sum()
    franja = round(min(w, h) * 0.02)
    lados = {"izquierda": (ox > 0, a[:, :franja]), "derecha": (ox + w < lado, a[:, -franja:]),
             "arriba": (oy > 0, a[:franja]), "abajo": (oy + h < lado, a[-franja:])}
    for nombre, (amplia, zona) in lados.items():
        if not amplia:
            continue
        z = zona.reshape(-1, 3)
        oscuro = (z.mean(axis=1) < 0.45 * mesa.mean()).mean()
        otro_tono = (np.linalg.norm(z / np.maximum(z.sum(axis=1, keepdims=True), 1e-3) - croma_mesa, axis=1) > 0.06).mean()
        if oscuro > 0.05 or otro_tono > 0.30:          # medido: mesa y pared ≤ 0,16 de otro tono; plato o comida ≥ 0,38
            return None, {"estado": "repetir", "motivo": f"en el borde de {nombre} hay algo que no es mesa "
                                                         f"(oscuro {oscuro:.0%}, otro tono {otro_tono:.0%}): seguramente plato o comida; completarlo sería inventar"}
    lienzo = Image.new("RGB", (lado, lado), (128, 128, 128))
    lienzo.paste(img, (ox, oy))
    conocida = np.zeros((lado, lado), bool)
    ya, yb, xa, xb = max(oy, 0), min(oy + h, lado), max(ox, 0), min(ox + w, lado)
    conocida[ya:yb, xa:xb] = True
    nueva = ~conocida
    # producto en coordenadas del lienzo, ensanchado DISTANCIA px
    s = np.zeros((lado, lado), bool)
    s[ya:yb, xa:xb] = sujeto[ya - oy:yb - oy, xa - ox:xb - ox]
    cerca = ndimage.binary_dilation(s, iterations=DISTANCIA)
    if (cerca & nueva).any():
        return None, {"estado": "repetir", "motivo": "habría que rellenar pegado al plato: no se puede sin inventar"}
    mascara = ndimage.binary_dilation(nueva, iterations=SOLAPE) & ~cerca
    info = {"estado": "ampliada", "lienzo": lado, "zona_nueva": round(float(nueva.mean()), 3),
            "motivo": f"se ha rellenado solo mesa: {nueva.mean():.0%} del cuadrado"}
    return (lienzo, mascara, conocida & ~mascara), info


def main():
    sel = json.loads((RAIZ / "scripts/fotos-seleccion.json").read_text())["fotos"]
    giros = {f["origen"]: f.get("giro", 0) for f in sel.values()}
    SALIDA.mkdir(parents=True, exist_ok=True)
    informe, trabajos = {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        for d in ("img", "mask", "out"):
            (tmp / d).mkdir()
        for id_ in PRODUCTOS:
            cfg = pr.pm.PLATOS_D.get(id_) or pr.CONFIG_EXTRA[id_]
            prefijo = sel[id_]["origen"].split("_")[0]
            for f in sorted(p.name for p in pr.ORIG.glob(prefijo + "_*.jpg")):
                datos, info = preparar(f, cfg, giros.get(f, 0))
                informe[f] = {"producto": id_, **info}
                print(f"  {info['estado']:>13}  {f}: {info['motivo']}", flush=True)
                if datos:
                    lienzo, mascara, intacta = datos
                    nombre = Path(f).stem + ".png"
                    lienzo.save(tmp / "img" / nombre)
                    Image.fromarray((mascara * 255).astype(np.uint8)).save(tmp / "mask" / nombre)
                    trabajos[f] = (nombre, lienzo, intacta)
        if trabajos:
            subprocess.run([str(IOPAINT), "run", "--model=lama", "--device=mps", f"--image={tmp / 'img'}",
                            f"--mask={tmp / 'mask'}", f"--output={tmp / 'out'}"], check=True)
        for f, (nombre, lienzo, intacta) in trabajos.items():
            res = Image.open(tmp / "out" / nombre).convert("RGB")
            # comprobación: fuera de la zona rellenada, la foto no ha cambiado
            dif = np.abs(np.asarray(res).astype(int) - np.asarray(lienzo).astype(int)).max(axis=2)[intacta]
            if dif.max() > 2:
                informe[f] = {**informe[f], "estado": "repetir", "motivo": f"LaMa cambió píxeles de la foto (máx. {dif.max()}): descartada"}
                print("  ✗ descartada", f, flush=True)
                continue
            destino = SALIDA / (Path(f).stem + ".ampliada.jpg")
            res.save(destino, quality=95)
            Image.open(tmp / "mask" / nombre).save(SALIDA / (Path(f).stem + ".ampliada-zona.png"))
            informe[f]["archivo"] = destino.name
    (SALIDA / "informe.json").write_text(json.dumps(informe, ensure_ascii=False, indent=1))
    print(f"→ {sum(1 for i in informe.values() if i['estado'] == 'ampliada')} ampliadas, "
          f"{sum(1 for i in informe.values() if i['estado'] == 'repetir')} a repetir · {SALIDA.relative_to(RAIZ)}/")


if __name__ == "__main__":
    main()
