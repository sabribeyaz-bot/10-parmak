#!/usr/bin/env python3
"""Programi tek bir HTML dosyasina toplar: 10_Parmak_X.Y_tek_dosya.html
Icinde exe, cmd ya da PowerShell yoktur; cift tiklayinca tarayicida acilir. Ag oyunlari yardimci istedigi icin yalnizca kurulu surumde calisir."""
import base64, mimetypes, re, sys
from pathlib import Path

kok = Path(__file__).resolve().parent.parent
web = kok / 'web'


def veri(yol):
    tur = mimetypes.guess_type(yol.name)[0] or 'application/octet-stream'
    return f'data:{tur};base64,' + base64.b64encode(yol.read_bytes()).decode()


def css(m):
    yol = web / m[1]
    metin = re.sub(r'url\(\s*["\']?(?!data:|#)([^"\')]+)["\']?\s*\)', lambda u: f'url({veri((yol.parent / u[1]).resolve())})', yol.read_text('utf-8'))
    return '<style>\n' + metin + '\n</style>'


def js(m):
    metin = (web / m[1]).read_text('utf-8')
    # Oyun kartlarinin adi calisirken belli olan resimleri
    metin = metin.replace("url(img/oyun_' + id + '.jpg)", "url(' + window.RESIM[id] + ')").replace("img/oyun_' + id + '.jpg", "' + window.RESIM[id] + '")
    metin = re.sub(r'''(["'])((?:img|audio)/[\w.-]+)\1''', lambda u: u[1] + veri(web / u[2]) + u[1], metin)
    if re.search(r'''["'(](?:img|audio)/''', metin):
        sys.exit(f'{m[1]}: gomulmeyen dosya kaldi')
    return '<script>\n' + metin.replace('</script', '<\\/script') + '\n</script>'


html = (web / 'index.html').read_text('utf-8')
surum = re.search(r'splash-ver">[^<]*?(\d+(?:\.\d+)+)<', html)[1]
html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
resim = ','.join(f'"{p.stem[5:]}":"{veri(p)}"' for p in sorted((web / 'img').glob('oyun_*.jpg')))
html = html.replace('<script src=', f'<script>window.RESIM={{{resim}}};</script>\n<script src=', 1)
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
html = re.sub(r'(src|href)="((?:img|audio)/[^"]+)"', lambda m: f'{m[1]}="{veri(web / m[2])}"', html)
cikti = kok / f'10_Parmak_{surum}_tek_dosya.html'
for eski in kok.glob('10_Parmak_*_tek_dosya.html'):
    eski.unlink()
cikti.write_text(html, 'utf-8', newline='\n')
oku = kok / 'README.md'  # indirme bağlantısı hep son sürümü göstersin
if oku.exists():
    oku.write_text(re.sub(r'10_Parmak_[\d.]+_tek_dosya\.html', cikti.name, oku.read_text('utf-8')), 'utf-8', newline='\n')
print(cikti.name, cikti.stat().st_size)
