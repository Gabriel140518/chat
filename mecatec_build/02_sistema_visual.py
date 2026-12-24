"""Cores (ASE, CSS, GPL), tipografia, icones e grafismos."""
from arte import *
import struct, shutil, icones, cairosvg
P = RAIZ / '02_IDENTIDADE_VISUAL'; C_ = P / 'CORES'; T_ = P / 'TIPOGRAFIA'; E_ = P / 'ELEMENTOS_GRAFICOS'
for d in (C_, T_ / 'FONTES', E_ / 'ICONES_SVG', E_ / 'ICONES_PNG', E_ / 'GRAFISMOS'): d.mkdir(parents=True, exist_ok=True)
NOMES = [('Preto profundo', 'preto'), ('Grafite', 'grafite'), ('Prata metálico', 'prata'), ('Prata claro', 'prata_claro'), ('Dourado champanhe', 'dourado'), ('Dourado escuro', 'dourado_escuro'), ('Branco', 'branco')]
def ase(dest):
    bl = b''
    def nm(s): return struct.pack('>H', len(s) + 1) + s.encode('utf-16-be') + b'\0\0'
    for esp in ('RGB', 'CMYK'):
        n = nm(f'MECATEC {esp}'); bl += struct.pack('>HI', 0xC001, len(n)) + n
        for t, k in NOMES:
            h = COR[k]; v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] if esp == 'RGB' else CMYK[h]; b = nm(f'MECATEC {t}') + (b'RGB ' if esp == 'RGB' else b'CMYK') + struct.pack(f'>{len(v)}f', *v) + struct.pack('>H', 0 if esp == 'RGB' else 2); bl += struct.pack('>HI', 1, len(b)) + b
        bl += struct.pack('>HI', 0xC002, 0)
    n = 2 * (len(NOMES) + 2); dest.write_bytes(b'ASEF' + struct.pack('>HHI', 1, 0, n) + bl)
ase(C_ / 'mecatec_paleta.ase')
(C_ / 'mecatec_cores.css').write_text(':root {\n' + ''.join(f'  --mecatec-{k.replace("_", "-")}: {COR[k]}; /* {t} */\n' for t, k in NOMES) + '}\n')
(C_ / 'mecatec_paleta.gpl').write_text('GIMP Palette\nName: MECATEC Premium\n#\n' + ''.join(' '.join(str(int(COR[k][i:i + 2], 16)) for i in (1, 3, 5)) + f'\t{t}\n' for t, k in NOMES))
for f in FONTES.iterdir(): shutil.copy(f, T_ / 'FONTES' / f.name)
for n, (t, _) in icones.ICONES.items():
    for suf, c, g in (('escuro', COR['prata'], COR['dourado']), ('claro', COR['grafite'], COR['dourado_escuro']), ('mono', '#000000', '#000000')):
        s = icones.svg(n, c, g); (E_ / 'ICONES_SVG' / f'{n}_{suf}.svg').write_text(s)
        if suf != 'mono': cairosvg.svg2png(s.encode(), write_to=str(E_ / 'ICONES_PNG' / f'{n}_{suf}.png'), output_width=512)
# grafismos
def w(nome, a, px=2400): (E_ / 'GRAFISMOS' / f'{nome}.svg').write_text(a.svg()); a.png(E_ / 'GRAFISMOS' / f'{nome}.png', px)
a = Arte('Padrao de simbolos', 400, 250, 0, COR['preto']); a.el += padrao(400, 250, 26, '#17191D'); w('padrao_simbolos', a)
a = Arte('Facetas 1:4', 400, 225, 0, COR['preto']); facetas(a, '#101215', '#1B1E23', COR['dourado'], larg=.5); w('facetas_1x4', a)
a = Arte('Fundo cantoneira', 400, 225, 0, COR['preto']); a.poli(COR['grafite'], (0, 0), (120, 0), (63.75, 225), (0, 225)); a.poli(COR['dourado'], (120, 0), (120.6, 0), (64.35, 225), (63.75, 225)); a.poli(COR['grafite'], (400, 0), (336, 0), (279.75, 225), (400, 225)); a.poli(COR['dourado'], (336, 0), (336.6, 0), (280.35, 225), (279.75, 225)); w('fundo_duplo_1x4', a)
a = Arte('Assinatura dos farois', 200, 40, 0); a.farois(100, 4, 180, COR['dourado'], 3); w('farois_dourado', a)
a = Arte('Regua tecnica', 200, 12, 0)
for i in range(101): h = 8 if i % 10 == 0 else 5 if i % 5 == 0 else 3; a.ret(i * 1.98 + .85, 0, i * 1.98 + 1.15, h,   # traco de 0,30 mm: acima do minimo de impressao
           COR['dourado'] if i == 50 else COR['prata'])
w('regua_tecnica', a)
