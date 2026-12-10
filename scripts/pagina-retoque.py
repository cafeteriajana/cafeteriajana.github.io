"""Página de antes/después del retoque de color: capturas/estilos/retoque/ (se ve con npm run servir -- --estilos
en /estilos/retoque/). Arriba la referencia (original, retoque de Jana y retocada con IA); debajo, cada foto de la
carta sin retoque (fotos-originales/auto-sin-retoque/, de fotos-v1.py --sin-retoque --salida ...) y con retoque
(fotos-originales/auto/). Uso: .venv/bin/python scripts/pagina-retoque.py"""
import html
import json
import re
import sys
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
import retoque  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
DEST = RAIZ / "capturas" / "estilos" / "retoque"
ANTES, DESPUES = RAIZ / "fotos-originales" / "auto-sin-retoque", RAIZ / "fotos-originales" / "auto"


def guardar(img, nombre, lado=900):
    img = img.convert("RGB")
    img.thumbnail((lado, lado), Image.LANCZOS)
    img.save(DEST / "img" / nombre, quality=86)


def main():
    (DEST / "img").mkdir(parents=True, exist_ok=True)
    carta = (RAIZ / "data" / "carta.js").read_text()
    nombres = dict(re.findall(r'id: "([^"]+)", nombre: "([^"]+)"', carta))
    ref = retoque.REF
    original = Image.open(ref / "referencia-original.png")
    guardar(original, "ref-original.jpg", 1200)
    guardar(retoque.aplicar(original.convert("RGB")), "ref-jana.jpg", 1200)
    guardar(Image.open(ref / "referencia-retocada.png"), "ref-ia.jpg", 1200)
    ids = [i for i in json.loads((DESPUES / "decisiones.json").read_text()) if (ANTES / f"{i}.jpg").exists()]
    for i in ids:
        guardar(Image.open(ANTES / f"{i}.jpg"), f"{i}-antes.jpg")
        guardar(Image.open(DESPUES / f"{i}.jpg"), f"{i}-despues.jpg")
    p = json.loads(retoque.PARAMS.read_text())["comprobacion"]
    fichas = "\n".join(f'''<section class="par">
  <h2>{html.escape(nombres.get(i, i))}</h2>
  <div class="comparar" style="--x:50%">
    <img src="img/{i}-despues.jpg" alt="Con retoque">
    <img class="antes" src="img/{i}-antes.jpg" alt="Sin retoque">
    <span class="et izq">Antes</span><span class="et der">Después</span>
    <input type="range" min="0" max="100" value="50" aria-label="Comparar {html.escape(nombres.get(i, i))}">
  </div>
</section>''' for i in ids)
    (DEST / "index.html").write_text(f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Retoque de color · antes y después</title>
<style>
:root{{--fondo:#f4ece2;--texto:#2a1d14;--suave:#6b5646;--linea:#d8c8b4}}
*{{box-sizing:border-box}} body{{margin:0;font:16px/1.45 system-ui,sans-serif;background:var(--fondo);color:var(--texto)}}
main{{max-width:760px;margin:0 auto;padding:20px 16px 60px}} h1{{font-size:1.4rem;margin:.2rem 0}} h2{{font-size:1.05rem;margin:1.6rem 0 .5rem}}
p{{color:var(--suave);margin:.3rem 0}} .ref{{display:grid;gap:10px;grid-template-columns:1fr}} .ref figure{{margin:0}}
.ref img{{width:100%;display:block;border-radius:10px}} figcaption{{font-size:.85rem;color:var(--suave);padding:4px 2px}}
@media (min-width:700px){{.ref{{grid-template-columns:1fr 1fr 1fr}}}}
.comparar{{position:relative;border-radius:12px;overflow:hidden;aspect-ratio:1;touch-action:pan-y}}
.comparar img{{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}}
.comparar .antes{{clip-path:inset(0 calc(100% - var(--x)) 0 0)}}
.comparar::after{{content:"";position:absolute;top:0;bottom:0;left:var(--x);width:2px;background:#fff;box-shadow:0 0 4px #0006;pointer-events:none}}
.comparar input{{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}}
.et{{position:absolute;top:8px;font-size:.75rem;background:#0008;color:#fff;padding:2px 8px;border-radius:99px;pointer-events:none}}
.izq{{left:8px}} .der{{right:8px}} .dato{{font-size:.85rem}}
</style></head><body><main>
<h1>Retoque de color · antes y después</h1>
<p>Solo color, luz y nitidez (LUT 3D <code>scripts/retoque-jana.cube</code>), sin IA generativa. Desliza el dedo sobre cada foto.</p>
<h2>Referencia</h2>
<div class="ref">
<figure><img src="img/ref-original.jpg" alt=""><figcaption>Original</figcaption></figure>
<figure><img src="img/ref-jana.jpg" alt=""><figcaption>Retoque Jana (el que se aplica)</figcaption></figure>
<figure><img src="img/ref-ia.jpg" alt=""><figcaption>Retocada con IA (la que gusta)</figcaption></figure>
</div>
<p class="dato">Diferencia media de color con la retocada (ΔE): original {p["dE_original_vs_retocada"]} → retoque {p["dE_transformada_vs_retocada"]}.</p>
{fichas}
</main>
<script>
document.querySelectorAll(".comparar input").forEach(function (r) {{
  r.addEventListener("input", function () {{ r.parentNode.style.setProperty("--x", r.value + "%"); }});
}});
</script></body></html>
''')
    print(f"✓ {DEST / 'index.html'} · {len(ids)} fotos")


if __name__ == "__main__":
    main()
