"""Exporta a familia de logotipos: SVG, PDF vetorial (RGB e CMYK), PNG transparente, EPS e DXF."""
import sys; sys.path.insert(0, str(__import__('pathlib').Path(__file__).parent))
from mtc import *
import cairosvg, ezdxf, zlib
from reportlab.pdfgen import canvas
P = RAIZ / '01_LOGOTIPOS'
for d in ('SVG', 'PDF/RGB_TELA', 'PDF/CMYK_IMPRESSAO', 'PNG', 'MONOCROMATICO/SVG', 'MONOCROMATICO/PDF', 'MONOCROMATICO/PNG', 'MONOCROMATICO/EPS', 'MONOCROMATICO/DXF_CORTE'): (P / d).mkdir(parents=True, exist_ok=True)
def cmyk(nome, esq, dest, larg_mm=200):
    mm = 72 / 25.4; W = larg_mm * mm; k = W / proporcao(nome); m = W * .06
    c = canvas.Canvas(str(dest), pagesize=(W + 2 * m, k + 2 * m), pageCompression=1); c.setTitle(f'MECATEC {nome} {esq} CMYK'); c.setAuthor('MECATEC')
    rl_logo(c, nome, esq, m, m, W, k + 2 * m); c.save()
def dxf(nome, dest, larg_mm=1000):
    doc = ezdxf.new('R2010', units=4); msp = doc.modelspace(); p = composicao(nome); b = limites(p); k = larg_mm / (b[2] - b[0])
    for i, n in enumerate(sorted({n for n, _ in p})): doc.layers.add(n.upper(), color=2 if n in ('triangulo', 'farol_e', 'farol_d', 'fio', 'arco') else 7)
    for n, g in p:
        for c in g.pontos(24):
            q = [((x - b[0]) * k, (b[3] - y) * k) for x, y in c]
            if math.dist(q[0], q[-1]) < 1e-6: q = q[:-1]
            msp.add_lwpolyline(q, close=True, dxfattribs={'layer': n.upper()})
    doc.saveas(dest)
n = 0
for nome in COMPOSICOES:
    larg = 2000 if nome.startswith('simbolo') or nome == 'compacto' else 3200
    for esq in ('metalico', 'prata', 'grafite'):
        s = svg(nome, esq); f = f'mecatec_{nome}_{esq}'
        (P / 'SVG' / f'{f}.svg').write_text(s); cairosvg.svg2png(s.encode(), write_to=str(P / 'PNG' / f'{f}.png'), output_width=larg)
        cairosvg.svg2pdf(s.encode(), write_to=str(P / 'PDF/RGB_TELA' / f'{f}_rgb.pdf'))
        if esq != 'metalico': cmyk(nome, esq, P / 'PDF/CMYK_IMPRESSAO' / f'{f}_cmyk.pdf', 60 if larg == 2000 else 200)
        n += 1
    for esq in ('mono_preto', 'mono_branco'):
        s = svg(nome, esq); f = f'mecatec_{nome}_{esq}'; M = P / 'MONOCROMATICO'
        (M / 'SVG' / f'{f}.svg').write_text(s); cairosvg.svg2png(s.encode(), write_to=str(M / 'PNG' / f'{f}.png'), output_width=larg)
        cmyk(nome, esq, M / 'PDF' / f'{f}.pdf', 60 if larg == 2000 else 200)
        if esq == 'mono_preto':
            cairosvg.svg2eps(s.encode(), write_to=str(M / 'EPS' / f'{f}.eps')); dxf(nome, M / 'DXF_CORTE' / f'mecatec_{nome}_largura1000mm.dxf')
print(n)
