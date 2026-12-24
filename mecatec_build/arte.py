"""Motor de artes-finais: cada peca e uma lista de contornos vetoriais com cor.
Exporta SVG, PDF CMYK com sangria e marcas de corte, e PNG. Textos sempre convertidos em curvas."""
from mtc import *
import cairosvg
MM = 72 / 25.4
def cmyk_de(h):
    h = h.upper()
    if h in CMYK: return CMYK[h]
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)); k = 1 - max(r, g, b)
    if k > .97: return (.6, .5, .5, 1)
    c = [(1 - v - k) / (1 - k) for v in (r, g, b)]; ucr = .55 * k; return tuple(round(min(1, v * (1 - k) + ucr), 3) for v in c) + (round(min(1, k * .92), 3),)
class Arte:
    def __init__(s, nome, w, h, sangria=3, fundo=None): s.nome, s.w, s.h, s.s, s.el, s.guias = nome, w, h, sangria, [], []; fundo and s.ret(-sangria, -sangria, w + sangria, h + sangria, fundo)
    def add(s, f, cor): s.el.append((f, cor)); return s
    def ret(s, x0, y0, x1, y1, cor): return s.add(ret(x0, y0, x1, y1), cor)
    def poli(s, cor, *p): return s.add(poli(*p), cor)
    def rret(s, x, y, w, h, r, cor): return s.add(rret(x, y, w, h, r), cor)
    def moldura(s, x, y, w, h, r, e, cor): return s.add(rret(x, y, w, h, r) + inverter(rret(x + e, y + e, w - 2 * e, h - 2 * e, max(r - e, .01))), cor)
    def logo(s, comp, esq, x, y, larg, anc='e'):
        p = composicao(comp); b = limites(p); k = larg / (b[2] - b[0]); x -= {'e': 0, 'm': larg / 2, 'd': larg}[anc]; f = cores(esq)
        for n, g in p: s.add(g.map(lambda q: ((q[0] - b[0]) * k + x, (q[1] - b[1]) * k + y)), f(n))
        return (b[3] - b[1]) * k
    def txt(s, t, x, y, cap, cor, fam='Sora-400', track=.0, anc='e'):
        f = texto(t, fam, cap, track); b = f.caixa(); dx = {'e': -b[0], 'm': -(b[0] + b[2]) / 2, 'd': -b[2]}[anc]; s.add(f.mover(x + dx, y), cor); return b[2] - b[0]
    def farois(s, x, y, larg, cor, e=None):
        """Par de laminas (assinatura luminosa) usado como marcador grafico."""
        e = e or larg * .035; m = larg / 2; g = larg * .05
        for sg in (-1, 1):
            pts = [(x + sg * m, y), (x + sg * g, y + (m - g) / 4), (x + sg * g, y + (m - g) / 4 + e), (x + sg * m, y + e)]; s.poli(cor, *pts)
    def svg(s, sangria=False, extra=''):
        b = s.s if sangria else 0
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-b} {-b} {s.w + 2 * b} {s.h + 2 * b}" width="{s.w + 2 * b}mm" height="{s.h + 2 * b}mm"><title>MECATEC {s.nome}</title><g fill-rule="evenodd">' + ''.join(f'<path fill="{c}" d="{f.d()}"/>' for f, c in s.el) + f'</g>{extra}</svg>')
    def png(s, dest, px=2400, sangria=False): cairosvg.svg2png(s.svg(sangria).encode(), write_to=str(dest), output_width=px); return dest
    def _pag(s, c, marcas):
        m = (s.s + 7) if marcas else 0; W, H = (s.w + 2 * m) * MM, (s.h + 2 * m) * MM; c.setPageSize((W, H)); c.saveState()
        if marcas:
            p = c.beginPath(); p.rect((m - s.s) * MM, (m - s.s) * MM, (s.w + 2 * s.s) * MM, (s.h + 2 * s.s) * MM); c.clipPath(p, stroke=0)
        for f, cor in s.el:
            from reportlab.lib.colors import CMYKColor
            c.setFillColor(CMYKColor(*cmyk_de(cor))); c.drawPath(rl_path(c, f, m * MM, m * MM, MM, H), stroke=0, fill=1, fillMode=0)
        c.restoreState()
        if marcas:
            from reportlab.lib.colors import CMYKColor
            c.setStrokeColor(CMYKColor(1, 1, 1, 1)); c.setLineWidth(.25)
            for x in (m, m + s.w):
                for y0, y1 in ((0, 5), (H / MM - 5, H / MM)): c.line(x * MM, y0 * MM, x * MM, y1 * MM)
            for y in (m, m + s.h):
                for x0, x1 in ((0, 5), (W / MM - 5, W / MM)): c.line(x0 * MM, y * MM, x1 * MM, y * MM)
            c.setFillColor(CMYKColor(0, 0, 0, 1)); c.setFont('Helvetica', 4.5); c.drawString((m + 4) * MM, 1.2 * MM, f'MECATEC | {s.nome} | {s.w:g} x {s.h:g} mm + sangria {s.s:g} mm | CMYK')
        c.setTrimBox((m * MM, m * MM, W - m * MM, H - m * MM)); c.setBleedBox(((m - s.s if marcas else 0) * MM,) * 2 + (W - (m - s.s if marcas else 0) * MM, H - (m - s.s if marcas else 0) * MM)); c.showPage()
def rret(x, y, w, h, r):
    k = r * (1 - K); X, Y = x + w, y + h
    return Forma([[(x + r, y), ('L', (X - r, y)), ('C', (X - k, y), (X, y + k), (X, y + r)), ('L', (X, Y - r)), ('C', (X, Y - k), (X - k, Y), (X - r, Y)), ('L', (x + r, Y)), ('C', (x + k, Y), (x, Y - k), (x, Y - r)), ('L', (x, y + r)), ('C', (x, y + k), (x + k, y), (x + r, y))]])
def pdf_cmyk(dest, *artes, marcas=True):
    from reportlab.pdfgen import canvas
    dest = Path(dest); dest.parent.mkdir(parents=True, exist_ok=True); c = canvas.Canvas(str(dest), pageCompression=1); c.setTitle('MECATEC ' + dest.stem); c.setAuthor('MECATEC')
    for a in artes: a._pag(c, marcas)
    c.save(); return dest
def salvar(pasta, nome, *artes, px=2400, marcas=True, previa=True, versoes=None):
    """PDF CMYK de producao + SVG por face + previa PNG."""
    P = RAIZ / pasta; P.mkdir(parents=True, exist_ok=True); pdf_cmyk(P / f'{nome}_CMYK.pdf', *artes, marcas=marcas)
    for i, a in enumerate(artes):
        suf = f"_{versoes[i]}" if versoes else (f'_{i + 1}' if len(artes) > 1 else ''); (P / f'{nome}{suf}.svg').write_text(a.svg(True)); previa and a.png(P / f'{nome}{suf}_previa.png', px, getattr(a, 'previa_sangria', False))
# ---------- grafismos proprios
def facetas(a, tom1='#0E0F12', tom2='#121418', cor_fio=None, lado='d', larg=.34):
    """Planos inclinados na razao 1:4 (o mesmo angulo das pernas do simbolo)."""
    s = a.s; w, h = a.w, a.h; T = h + 2 * s; dx = T / 4
    if lado == 'd':
        x = w * (1 - larg); a.poli(tom1, (x + dx, -s), (w + s, -s), (w + s, h + s), (x, h + s)); x2 = x + w * larg * .45; a.poli(tom2, (x2 + dx, -s), (w + s, -s), (w + s, h + s), (x2, h + s))
        if cor_fio: e = max(w * .0016, .12); a.poli(cor_fio, (x2 + dx, -s), (x2 + dx + e, -s), (x2 + e, h + s), (x2, h + s))
    else:
        x = w * larg; a.poli(tom1, (-s, -s), (x + dx, -s), (x, h + s), (-s, h + s))
def padrao(w, h, passo=24, cor='#121317', esc=.62):
    """Malha tonal de simbolos em quinconcio, para forros, sacolas e fundos."""
    out = []; s = composicao('simbolo_reduzido'); k = passo * esc / 240; ny = int(h / (passo * .5)) + 3
    for j in range(-1, ny):
        for i in range(-1, int(w / passo) + 2):
            x = i * passo + (passo / 2 if j % 2 else 0); y = j * passo * .5; out.append(Forma([c for _, g in s for c in g.escalar(k).mover(x, y).cont]))
    return [(f, cor) for f in out]
def campo(v, rot): return v if v else f'[{rot}]'
FONE = DADOS['telefone']
