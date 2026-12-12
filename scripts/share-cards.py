#!/usr/bin/env python3
"""ONDA · tarjetas de imagen para compartir cada plan.

Lee output/share-manifest.json (de scripts/share-pages.mjs --manifest) y escribe en site/e/<id>/:
  og.jpg     1200x630   vista previa de WhatsApp, Facebook, X
  post.jpg   1080x1350  post de Instagram
  story.jpg  1080x1920  historia de Instagram / estado de WhatsApp
Solo necesita Pillow. Si falta o falla, el sitio sigue igual (las páginas usan la imagen general de ONDA).
Las tarjetas son tipográficas: un bloque de color con el día del plan y una onda dibujada.\nLa historia usa la O de ONDA gigante sobre coral, con la fecha adentro.
No usan ilustraciones ni fotos, así nada sugiere algo que el plan no es.
"""
import hashlib, json, math, os, sys
from datetime import date as _date
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FONTS = os.path.join(ROOT, 'scripts', 'fonts')
STAMPS = os.path.join(ROOT, 'data', 'share-cards.json')
VERSION = 'cards-v3'

PAPER, INK, QUIET, CORAL, COBALT, WHITE = '#faf7ef', '#131b2c', '#526070', '#f76457', '#2559d9', '#ffffff'

def serif(size): return ImageFont.truetype(os.path.join(FONTS, 'DMSerifDisplay-Regular.ttf'), size)
def sans(size, weight='Bold'):
    f = ImageFont.truetype(os.path.join(FONTS, 'DMSans-var.ttf'), size)
    try: f.set_variation_by_name(weight)
    except Exception: pass
    return f

def wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= width or not cur: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def fit_title(draw, text, width, max_lines, start, minimum):
    size = start
    while size > minimum:
        f = serif(size); lines = wrap(draw, text, f, width)
        if len(lines) <= max_lines and all(draw.textlength(l, font=f) <= width for l in lines): return f, lines
        size -= 4
    f = serif(minimum); lines = wrap(draw, text, f, width)
    if len(lines) > max_lines:
        lines = lines[:max_lines]
        while draw.textlength(lines[-1] + '…', font=f) > width and ' ' in lines[-1]: lines[-1] = lines[-1].rsplit(' ', 1)[0]
        lines[-1] += '…'
    return f, lines

def ellipsize(draw, text, font, width):
    if draw.textlength(text, font=font) <= width: return text
    while text and draw.textlength(text + '…', font=font) > width: text = text[:-1]
    return text.rstrip(' ,·') + '…'

MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
DAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
TONES = {  # fondo, onda, texto
    'Música': (CORAL, '#ff9a8f', WHITE), 'Fiestas': (INK, '#3a4a6b', PAPER), 'Cultura': (COBALT, '#5f86ea', WHITE),
    'Deporte': ('#1d7a55', '#4fa77f', WHITE), 'Aire libre': ('#1d7a55', '#4fa77f', WHITE),
    'Encuentros': ('#e3a72f', '#f2c76d', INK), 'Bienestar': ('#e3a72f', '#f2c76d', INK), 'Gastronomía': ('#e3a72f', '#f2c76d', INK),
}

def block(item, w, h):
    """Bloque de color con el día grande y una onda simple: la cara visual de la tarjeta."""
    bg, wave, fg = TONES.get(item.get('category'), (COBALT, '#5f86ea', WHITE))
    img = Image.new('RGB', (w, h), bg); d = ImageDraw.Draw(img)
    # tres ondas suaves en la parte de abajo
    amp, lw = h * 0.035, max(3, int(min(w, h) * 0.012))
    for k in range(3):
        base = h * (0.74 + k * 0.075)
        pts = [(x, base + amp * math.sin(x / w * math.pi * 2.4 + k * 0.9)) for x in range(-10, w + 11, 6)]
        d.line(pts, fill=wave, width=lw, joint='curve')
    try: day = _date.fromisoformat(item.get('iso') or '')
    except Exception: day = None
    if day:
        top = sans(int(min(w, h) * 0.075), 'Bold')
        d.text((w / 2, h * 0.15), DAYS[day.weekday()].upper(), font=top, fill=fg, anchor='mm')
        big = serif(int(min(w, h) * 0.40))
        d.text((w / 2, h * 0.43), str(day.day), font=big, fill=fg, anchor='mm')
        mon = sans(int(min(w, h) * 0.075), 'Bold')
        d.text((w / 2, h * 0.665), MONTHS[day.month - 1].upper(), font=mon, fill=fg, anchor='mm')
    else:
        d.text((w / 2, h * 0.42), 'ONDA.', font=serif(int(min(w, h) * 0.3)), fill=fg, anchor='mm')
    return img

def logo(draw, x, y, size, color=INK, dot=CORAL):
    f = serif(size)
    draw.text((x, y), 'ONDA', font=f, fill=color, anchor='ls')
    w = draw.textlength('ONDA', font=f)
    r = size * 0.09
    draw.ellipse((x + w + r * 0.6, y - r * 2, x + w + r * 2.6, y), fill=dot)

def chip(draw, x, y, text, size, fill=CORAL, color=WHITE):
    f = sans(size, 'Bold'); text = text.upper()
    w = draw.textlength(text, font=f); ph, pv = size * 0.8, size * 0.45
    draw.rounded_rectangle((x, y, x + w + 2 * ph, y + size + 2 * pv), radius=(size + 2 * pv) / 2, fill=fill)
    draw.text((x + ph, y + pv + size * 0.5), text, font=f, fill=color, anchor='lm')
    return x + w + 2 * ph

def caption(img, text, size):
    d = ImageDraw.Draw(img); f = sans(size, 'Medium'); m = size
    w = d.textlength(text, font=f)
    d.rounded_rectangle((m, img.height - m - size * 1.9, m + w + size * 1.2, img.height - m), radius=size * 0.5, fill=(19, 27, 44))
    d.text((m + size * 0.6, img.height - m - size * 0.95), text, font=f, fill=PAPER, anchor='lm')

def when(item):
    t = ' · '.join(x for x in [item['date'], item['time']] if x)
    return t[:1].upper() + t[1:]

def panel(draw, item, x, y, w, scale, title_lines, title_start, footer_y):
    """Texto del plan: categoría, título, fecha y lugar. Devuelve la altura usada."""
    cx = chip(draw, x, y, item['category'] or 'Plan', int(20 * scale))
    if item.get('free'): chip(draw, cx + 12 * scale, y, 'Gratis', int(20 * scale), fill=COBALT)
    ty = y + 70 * scale
    f, lines = fit_title(draw, item['title'], w, title_lines, int(title_start * scale), int(40 * scale))
    lh = f.size * 1.06
    for i, l in enumerate(lines): draw.text((x, ty + f.size + i * lh), l, font=f, fill=INK, anchor='ls')
    iy = ty + f.size + (len(lines) - 1) * lh + 58 * scale
    fd = sans(int(30 * scale), 'Bold'); draw.text((x, iy), ellipsize(draw, when(item), fd, w), font=fd, fill=CORAL, anchor='ls')
    if item.get('place'):
        fp = sans(int(28 * scale), 'Regular')
        draw.text((x, iy + 44 * scale), ellipsize(draw, item['place'], fp, w), font=fp, fill=QUIET, anchor='ls')
    logo(draw, x, footer_y, int(44 * scale))
    fu = sans(int(24 * scale), 'Bold')
    draw.text((x + w, footer_y), 'enonda.app', font=fu, fill=COBALT, anchor='rs')

def og(item):
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), PAPER)
    pic = block(item, 520, H); img.paste(pic, (W - 520, 0))
    d = ImageDraw.Draw(img)
    panel(d, item, 56, 52, 1200 - 520 - 56 * 2, 1.0, 3, 64, H - 48)
    return img

def post(item):
    W, H = 1080, 1350
    img = Image.new('RGB', (W, H), PAPER)
    ph = 690
    pic = block(item, W, ph); img.paste(pic, (0, 0))
    d = ImageDraw.Draw(img)
    panel(d, item, 72, ph + 48, W - 144, 1.25, 3, 66, H - 60)
    return img

def big_o(size, ring=INK, inner=PAPER, wave=COBALT):
    """La O de ONDA (la del favicon: aro, centro claro y una onda) dibujada al tamaño pedido."""
    s = size * 2; k = s / 64
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    d.ellipse((2 * k, 2 * k, 62 * k, 62 * k), fill=ring)
    d.ellipse((11 * k, 11 * k, 53 * k, 53 * k), fill=inner)
    def bez(a, b, c, e, n=40):
        return [((1-t)**3*a[0]+3*(1-t)**2*t*b[0]+3*(1-t)*t*t*c[0]+t**3*e[0],
                 (1-t)**3*a[1]+3*(1-t)**2*t*b[1]+3*(1-t)*t*t*c[1]+t**3*e[1]) for t in (i / n for i in range(n + 1))]
    pts = (bez((9, 33), (19, 23), (27, 24), (38, 31)) + bez((38, 31), (45, 36), (52, 36), (57, 29)) + [(57, 38)]
           + bez((57, 38), (51, 44), (43, 45), (33, 39)) + bez((33, 39), (25, 34), (18, 32), (9, 40)))
    layer = Image.new('RGBA', (s, s), (0, 0, 0, 0)); ImageDraw.Draw(layer).polygon([(x * k, y * k) for x, y in pts], fill=wave)
    mask = Image.new('L', (s, s), 0); ImageDraw.Draw(mask).ellipse((11 * k, 11 * k, 53 * k, 53 * k), fill=255)
    img.paste(layer, (0, 0), Image.composite(layer.getchannel('A'), mask, mask))
    return img.resize((size, size), Image.LANCZOS)

def story(item):
    """Historia de Instagram: fondo coral, la O de ONDA gigante con la fecha adentro.
    Arriba y abajo quedan libres las zonas que tapa Instagram; abajo entra el sticker de enlace."""
    W, H = 1080, 1920
    img = Image.new('RGBA', (W, H), CORAL); d = ImageDraw.Draw(img)
    logo(d, 80, 290, 70, color=WHITE, dot=INK)
    d.text((W - 80, 290), 'enonda.app', font=sans(34, 'Bold'), fill=WHITE, anchor='rs')
    size, top = 1000, 350
    img.alpha_composite(big_o(size), (int((W - size) / 2), top))
    cx, cy = W / 2, top + size / 2
    try: day = _date.fromisoformat(item.get('iso') or '')
    except Exception: day = None
    if day:
        d.text((cx, cy - 205), DAYS[day.weekday()].upper(), font=sans(48, 'Bold'), fill=INK, anchor='mm')
        d.text((cx, cy - 25), str(day.day), font=serif(280), fill=INK, anchor='mm')
        d.text((cx, cy + 165), MONTHS[day.month - 1].upper(), font=sans(48, 'Bold'), fill=INK, anchor='mm')
    else:
        d.text((cx, cy), 'ONDA.', font=serif(150), fill=INK, anchor='mm')
    f, lines = fit_title(d, item['title'], W - 160, 2, 104, 60)
    lh = f.size * 1.02
    y = top + size + 40 + f.size * 0.8
    for i, l in enumerate(lines): d.text((cx, y + i * lh), l, font=f, fill=WHITE, anchor='ms')
    y += (len(lines) - 1) * lh + 66
    meta = ' · '.join(x for x in [item.get('time'), item.get('place'), 'Gratis' if item.get('free') else ''] if x)
    fm = sans(34, 'Bold')
    d.text((cx, y), ellipsize(d, meta, fm, W - 160), font=fm, fill=INK, anchor='ms')
    return img.convert('RGB')

def main():
    manifest = os.path.join(ROOT, 'output', 'share-manifest.json')
    data = json.load(open(manifest, encoding='utf-8'))
    stamps = json.load(open(STAMPS, encoding='utf-8')) if os.path.exists(STAMPS) else {}
    made = kept = failed = 0
    font_sig = ''.join(str(os.path.getsize(os.path.join(FONTS, f))) for f in sorted(os.listdir(FONTS)))
    for item in data['items']:
        out = os.path.join(ROOT, 'site', 'e', item['id'])
        key = {k: item.get(k) for k in ('title', 'category', 'date', 'iso', 'time', 'place', 'free')}
        sig = hashlib.sha256(json.dumps([VERSION, key, font_sig], ensure_ascii=False).encode()).hexdigest()[:16]
        files = [os.path.join(out, n) for n in ('og.jpg', 'post.jpg', 'story.jpg')]
        if stamps.get(item['id']) == sig and all(os.path.exists(f) for f in files): kept += 1; continue
        try:
            os.makedirs(out, exist_ok=True)
            og(item).save(files[0], 'JPEG', quality=70, optimize=True, progressive=True, subsampling=2)
            post(item).save(files[1], 'JPEG', quality=70, optimize=True, progressive=True, subsampling=2)
            story(item).save(files[2], 'JPEG', quality=68, optimize=True, progressive=True, subsampling=2)
            stamps[item['id']] = sig; made += 1
        except Exception as exc:
            failed += 1; print(f"aviso: no pude hacer la tarjeta de {item['id']}: {exc}", file=sys.stderr)
    live = {i['id'] for i in data['items']}
    stamps = {k: v for k, v in stamps.items() if k in live}
    with open(STAMPS, 'w', encoding='utf-8') as fh: json.dump(stamps, fh, indent=1, sort_keys=True); fh.write('\n')
    print(f'ONDA tarjetas: {made} nuevas, {kept} sin cambios, {failed} con error')

if __name__ == '__main__':
    main()
