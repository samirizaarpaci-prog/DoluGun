"""DM Sans ve Gelasio yazı tiplerini Türkçe için küçültüp (alt küme) yazi.css içine gömer.

WebView, file:// sayfalarında yazı tipi dosyalarını engelleyebildiği için yazı tipleri CSS'e base64 olarak konur.
İkisi de SIL OFL 1.1 lisanslıdır (araclar/yazi/OFL-*.txt); ayrılmış ad yoktur, alt küme almak serbesttir.
Değişken (variable) dosyalardan gereken kalınlıklar sabit yazı tipi olarak çıkarılır.
Kullanım: python3 araclar/yazi_uret.py
"""
import base64
import io
import os

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

KOK = os.path.dirname(os.path.abspath(__file__))
CIKTI = os.path.join(KOK, '..', 'app', 'src', 'main', 'assets', 'yazi.css')
KARAKTER = (list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + list(range(0x100, 0x180)) +
            [0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2022, 0x00B7, 0x2192, 0x2190, 0x2212])

# (kaynak dosya, CSS adı, kalınlık, yatık mı, eksen ayarları)
YAZILAR = [
    ('DMSans.ttf', 'DM Sans', 400, False, {'wght': 400, 'opsz': 14}),
    ('DMSans.ttf', 'DM Sans', 500, False, {'wght': 500, 'opsz': 14}),
    ('DMSans.ttf', 'DM Sans', 600, False, {'wght': 600, 'opsz': 14}),
    ('DMSans-Italic.ttf', 'DM Sans', 400, True, {'wght': 400, 'opsz': 14}),
    ('Gelasio.ttf', 'Gelasio', 700, False, {'wght': 700}),
]


def kucult(yol, eksen):
    f = TTFont(yol)
    if 'fvar' in f:
        f = instancer.instantiateVariableFont(f, eksen)
    s = subset.Subsetter(subset.Options(layout_features=['kern', 'liga', 'case', 'locl', 'ccmp', 'mark', 'mkmk', 'tnum'],
                                        name_IDs=['*'], notdef_outline=True, glyph_names=False))
    s.populate(unicodes=KARAKTER)
    s.subset(f)
    b = io.BytesIO()
    f.save(b)
    return b.getvalue()


parca = ['/* Üretildi: araclar/yazi_uret.py — DM Sans ve Gelasio (SIL OFL 1.1), Türkçe alt küme. */']
for dosya, ad, kalinlik, yatik, eksen in YAZILAR:
    veri = kucult(os.path.join(KOK, 'yazi', dosya), eksen)
    parca.append("@font-face { font-family: '%s'; font-weight: %d; font-style: %s; font-display: block; "
                 "src: url(data:font/ttf;base64,%s) format('truetype'); }"
                 % (ad, kalinlik, 'italic' if yatik else 'normal', base64.b64encode(veri).decode()))
    print(ad, kalinlik, 'yatık' if yatik else '', len(veri), 'bayt')
with open(CIKTI, 'w', encoding='utf-8') as c:
    c.write('\n'.join(parca) + '\n')
print('yazi.css', os.path.getsize(CIKTI), 'bayt')
