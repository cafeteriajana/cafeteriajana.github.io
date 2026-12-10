"""BiRefNet (MIT, https://github.com/ZhengPeng7/BiRefNet) en local con PyTorch: máscara del producto para el estilo D.

Sustituye a rembg. Usa el chip del Mac (MPS) si está; si no, CPU. Los pesos se descargan una vez a ~/.cache/huggingface/.
El repositorio trae su propio código (trust_remote_code): se fija a un commit concreto para que no cambie por debajo.
Modelos:
  "birefnet"     ZhengPeng7/BiRefNet      general, entrada 1024 px
  "birefnet-hr"  ZhengPeng7/BiRefNet_HR   alta resolución, entrada 2048 px. NO usar en este Mac (16 GB): en MPS se
                 queda sin memoria y no termina (probado 2026-12-10). Se deja por si se usa en un equipo con más memoria.
"""
import numpy as np
import torch
from PIL import Image

MODELOS = {
    "birefnet": ("ZhengPeng7/BiRefNet", "e2bf8e4460fc8fa32bba5ea4d94b3233d367b0e4", 1024),
    "birefnet-hr": ("ZhengPeng7/BiRefNet_HR", "a7a562f6fd16021180f2f4348f4de003a2d3d1e1", 2048),
}
_cargados = {}
DISPOSITIVO = "mps" if torch.backends.mps.is_available() else "cpu"
MEDIA = np.array([0.485, 0.456, 0.406], np.float32)
DESV = np.array([0.229, 0.224, 0.225], np.float32)


def _modelo(nombre):
    if nombre not in _cargados:
        from transformers import AutoModelForImageSegmentation
        repo, commit, _ = MODELOS[nombre]
        m = AutoModelForImageSegmentation.from_pretrained(repo, revision=commit, trust_remote_code=True)
        _cargados[nombre] = m.to(DISPOSITIVO).eval()
    return _cargados[nombre]


@torch.no_grad()
def mascara(img, nombre="birefnet"):
    """img: PIL RGB. Devuelve máscara L (0-255) del mismo tamaño."""
    lado = MODELOS[nombre][2]
    x = (np.asarray(img.convert("RGB").resize((lado, lado), Image.BILINEAR)).astype(np.float32) / 255 - MEDIA) / DESV
    t = torch.from_numpy(x.transpose(2, 0, 1)).unsqueeze(0).to(DISPOSITIVO)
    pred = _modelo(nombre)(t)[-1].sigmoid().squeeze().float().cpu().numpy()
    return Image.fromarray((pred * 255).astype(np.uint8)).resize(img.size, Image.BILINEAR)
