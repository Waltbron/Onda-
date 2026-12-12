#!/usr/bin/env python3
"""Arma las miniaturas de las ilustraciones (WebP de 480 y 720 px de ancho) en site/assets/editorial/480/ y 720/.

480 px: tarjetas de la agenda. 720 px: recomendaciones en el celular (antes bajaban la de 1000 px, 3 a 4 veces más pesada).

Se corre solo al sumar o cambiar una ilustración: `python3 scripts/miniaturas.py`.
El test engine/tests/imagenes.test.mjs falla si a alguna ilustración le falta su miniatura.
"""
import shutil
from pathlib import Path
from PIL import Image

ANCHOS = (480, 720)
CALIDAD = 72
base = Path(__file__).resolve().parent.parent / "site" / "assets" / "editorial"


def miniaturas(ancho_max):
    destino = base / str(ancho_max)
    destino.mkdir(exist_ok=True)

    hechas = 0
    for origen in sorted(base.glob("*.webp")):
        salida = destino / origen.name
        if salida.exists() and salida.stat().st_mtime >= origen.stat().st_mtime:
            continue
        with Image.open(origen) as im:
            ancho, alto = im.size
            if ancho > ancho_max:
                im = im.resize((ancho_max, round(alto * ancho_max / ancho)), Image.LANCZOS)
            im.save(salida, "WEBP", quality=CALIDAD, method=6)
        # Si la ilustración ya era chica, la miniatura nunca pesa más que la original.
        if salida.stat().st_size > origen.stat().st_size:
            shutil.copyfile(origen, salida)
        hechas += 1

    # Borra miniaturas de ilustraciones que ya no existen.
    for vieja in destino.glob("*.webp"):
        if not (base / vieja.name).exists():
            vieja.unlink()

    print(f"Miniaturas al día ({hechas} nuevas) en {destino.relative_to(base.parent.parent.parent)}")


for ancho_max in ANCHOS:
    miniaturas(ancho_max)
