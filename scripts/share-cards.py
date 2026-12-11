#!/usr/bin/env python3
"""ONDA · tarjetas de imagen para compartir cada plan.

Lee output/share-manifest.json (de scripts/share-pages.mjs --manifest) y escribe en site/e/<id>/:
  og.jpg     1200x630   vista previa de WhatsApp, Facebook, X
  post.jpg   1080x1350  post de Instagram
  story.jpg  1080x1920  historia de Instagram / estado de WhatsApp
Solo necesita Pillow. Si falta o falla, el sitio sigue igual (las páginas usan la imagen general de ONDA).
Las tarjetas usan solo ilustraciones propias de ONDA, nunca fotos de terceros.
"""
import hashlib, json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FONTS = os.path.join(ROOT, 'scripts', 'fonts')
STAMPS = os.path.join(ROOT, 'data', 'share-cards.json')
VERSION = 'cards-v1'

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

def picture(item, w, h):
    if item.get('visual') and os.path.exists(item['visual']):
        try:
            img = Image.open(item['visual']).convert('RGB')
            return ImageOps.fit(img, (w, h), Image.LANCZOS, centering=(0.5, 0.45))
        except Exception: pass
    img = Image.new('RGB', (w, h), COBALT)
    d = ImageDraw.Draw(img); f = serif(int(min(w, h) * 0.32))
    d.text((w / 2, h / 2), 'ONDA.', font=f, fill=PAPER, anchor='mm')
    return img

def logo(draw, x, y, size, color=INK):
    f = serif(size)
    draw.text((x, y), 'ONDA', font=f, fill=color, anchor='ls')
    w = draw.textlength('ONDA', font=f)
    r = size * 0.09
    draw.ellipse((x + w + r * 0.6, y - r * 2, x + w + r * 2.6, y), fill=CORAL)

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
    pic = picture(item, 520, H); caption(pic, 'Ilustración ONDA', 15); img.paste(pic, (W - 520, 0))
    d = ImageDraw.Draw(img)
    panel(d, item, 56, 52, 1200 - 520 - 56 * 2, 1.0, 3, 64, H - 48)
    return img

def post(item):
    W, H = 1080, 1350
    img = Image.new('RGB', (W, H), PAPER)
    ph = 690
    pic = picture(item, W, ph); caption(pic, 'Ilustración ONDA', 20); img.paste(pic, (0, 0))
    d = ImageDraw.Draw(img)
    panel(d, item, 72, ph + 48, W - 144, 1.25, 3, 66, H - 60)
    return img

def story(item):
    W, H = 1080, 1920
    img = Image.new('RGB', (W, H), PAPER)
    top, ph = 230, 860
    d = ImageDraw.Draw(img)
    logo(d, 80, 150, 76)
    d.text((W - 80, 150), 'Planes en el Este', font=sans(30, 'Medium'), fill=QUIET, anchor='rs')
    pic = picture(item, W - 160, ph); caption(pic, 'Ilustración ONDA', 22); img.paste(pic, (80, top))
    panel(d, item, 80, top + ph + 70, W - 160, 1.45, 3, 64, H - 130)
    fm = sans(32, 'Bold'); msg = 'Mirá más planes en enonda.app'
    d.text((W / 2, H - 50), msg, font=fm, fill=INK, anchor='ms')
    return img

def main():
    manifest = os.path.join(ROOT, 'output', 'share-manifest.json')
    data = json.load(open(manifest, encoding='utf-8'))
    stamps = json.load(open(STAMPS, encoding='utf-8')) if os.path.exists(STAMPS) else {}
    made = kept = failed = 0
    font_sig = ''.join(str(os.path.getsize(os.path.join(FONTS, f))) for f in sorted(os.listdir(FONTS)))
    for item in data['items']:
        out = os.path.join(ROOT, 'site', 'e', item['id'])
        key = {k: item.get(k) for k in ('title', 'category', 'date', 'time', 'place', 'free')}
        vis = item.get('visual') or ''
        sig = hashlib.sha256(json.dumps([VERSION, key, os.path.basename(vis), font_sig], ensure_ascii=False).encode()).hexdigest()[:16]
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
