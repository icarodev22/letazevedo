"""Gera as versões web das fotos oficiais da Let Azevedo.
Uso: python3 scripts/prepare_media.py <pasta_originais> <pasta_images>
Cada foto aparece UMA única vez no site (ver MEDIA.md)."""
import sys, os
from PIL import Image, ImageOps
SRC, OUT = sys.argv[1], sys.argv[2]

# destino/nome  ->  (arquivo original, larguras)
PHOTOS = {
    "hero/let-palco-vermelho":    ("35bbcaf0-image.jpg", (480, 720, 960, 1164)),   # Hero (foto única; 1164 = resolução original)
    "gallery/let-microfone":      ("e2c9aaa1-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-palco-azul":     ("3f8d9c78-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-corset-branco":  ("dc8ceba6-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-corset-preto":   ("419a0900-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-jaqueta-prata":  ("7c928639-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-de-costas":      ("5c62b8c7-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-cabine":         ("346454f8-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-presskit-pink":  ("46d834d6-image.jpg", (640, 1200)),   # Galeria
    "gallery/palco-fogos":        ("20894412-image.jpg", (640, 1200)),   # Galeria
    "gallery/let-palco-fumaca":   ("b501b253-image.jpg", (640, 1200)),   # Galeria
    "shows/palco-painel-pink":    ("6cb8f1ee-image.jpg", (960, 1920)),   # Stage takeover
    "shows/palco-chamas":         ("27f0f46f-image.jpg", (960, 1920)),   # Fundo da área de shows
}
for name, (fn, widths) in PHOTOS.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, fn))).convert("RGB")
    os.makedirs(os.path.dirname(os.path.join(OUT, name)), exist_ok=True)
    for w in widths:
        r = im.copy(); r.thumbnail((w, 10000), Image.LANCZOS)
        r.save(os.path.join(OUT, f"{name}-{w}.webp"), "WEBP", quality=80, method=6)
    print(name, im.size)
