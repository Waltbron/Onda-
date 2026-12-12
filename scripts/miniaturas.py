#!/usr/bin/env python3
"""Arma las miniaturas de las ilustraciones (480 px de ancho, WebP) en site/assets/editorial/480/.

Se corre solo al sumar o cambiar una ilustración: `python3 scripts/miniaturas.py`.
El test engine/tests/imagenes.test.mjs falla si a alguna ilustración le falta su miniatura.
"""
from pathlib import Path
from PIL import Image

ANCHO = 480
CALIDAD = 72
base = Path(__file__).resolve().parent.parent / "site" / "assets" / "editorial"
destino = base / ANCHO.__str__()
destino.mkdir(exist_ok=True)

hechas = 0
for origen in sorted(base.glob("*.webp")):
    salida = destino / origen.name
    if salida.exists() and salida.stat().st_mtime >= origen.stat().st_mtime:
        continue
    with Image.open(origen) as im:
        ancho, alto = im.size
        if ancho > ANCHO:
            im = im.resize((ANCHO, round(alto * ANCHO / ancho)), Image.LANCZOS)
        im.save(salida, "WEBP", quality=CALIDAD, method=6)
    hechas += 1

# Borra miniaturas de ilustraciones que ya no existen.
for vieja in destino.glob("*.webp"):
    if not (base / vieja.name).exists():
        vieja.unlink()

print(f"Miniaturas al día ({hechas} nuevas) en {destino.relative_to(base.parent.parent.parent)}")
