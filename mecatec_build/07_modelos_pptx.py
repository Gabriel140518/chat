"""Modelos de publicações e stories editáveis em PowerPoint (texto vivo sobre fundo pronto)."""
import json, subprocess
from importlib import import_module
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from doc import *
dg = import_module('07_digital'); K = 9525
def familia(f, w):
    if f == 'Sora': return {300: 'Sora Light', 400: 'Sora', 500: 'Sora Medium', 600: 'Sora SemiBold', 700: 'Sora'}.get(w, 'Sora')
    if f == 'Inter': return {500: 'Inter Medium', 600: 'Inter SemiBold'}.get(w, 'Inter')
    return {500: 'JetBrains Mono Medium'}.get(w, 'JetBrains Mono')
def deck(pecas, w, h, dest):
    J = []
    for k, v in pecas.items(): J.append(dict(html=dg.pag(v, w, h, 'mod_' + k + str(h)), w=w, h=h, fundo=str(S / f'mod_{k}{h}.jpg'), txt=str(S / f'mod_{k}{h}.txt.json')))
    l = S / f'mod{h}.json'; l.write_text(json.dumps(J)); subprocess.run(['node', str(A / 'extrai.js'), str(l)], check=True)
    P = Presentation(); P.slide_width, P.slide_height = Emu(w * K), Emu(h * K); P.core_properties.title = 'MECATEC: ' + dest.stem; P.core_properties.author = 'MECATEC'
    for j in J:
        s = P.slides.add_slide(P.slide_layouts[6]); s.shapes.add_picture(j['fundo'], 0, 0, P.slide_width, P.slide_height).name = 'Fundo'
        for n, t in enumerate(json.loads(Path(j['txt']).read_text())):
            c = s.shapes.add_textbox(Emu(int(t['x'] * K)), Emu(int(t['y'] * K)), Emu(int(min(t['w'] + 26, w - t['x'] - 20) * K)), Emu(int(t['h'] * K))); c.name = f'Texto {n + 1}'; f = c.text_frame; f.word_wrap = True; f.margin_left = f.margin_right = f.margin_top = f.margin_bottom = 0
            if t['cen']: f.vertical_anchor = MSO_ANCHOR.MIDDLE
            for i, ln in enumerate(t['l']):
                p = f.paragraphs[0] if i == 0 else f.add_paragraph(); p.line_spacing = round(t['lh'] * .80, 2); p.alignment = PP_ALIGN.CENTER if t['cen'] else PP_ALIGN.LEFT
                for q, r in enumerate(ln):
                    tx = r['t'].lstrip() if q == 0 else r['t']; tx = tx.rstrip() if q == len(ln) - 1 else tx
                    if not tx: continue
                    u = p.add_run(); u.text = tx; u.font.size = Pt(round(r['z'] * .75, 1)); fm = familia(r['f'], r['w']); u.font.name = fm; u.font.color.rgb = RGBColor.from_string(r['c'][1:].upper()); rp = u._r.get_or_add_rPr(); rp.set('lang', 'pt-BR')
                    if t['ls']: rp.set('spc', str(int(t['ls'] * 75)))
                    for tg in ('a:ea', 'a:cs'): e = rp.makeelement(qn(tg), {'typeface': fm}); rp.append(e)
    dest.parent.mkdir(parents=True, exist_ok=True); P.save(dest); print(dest.name, len(J), 'lâminas')
if __name__ == '__main__': deck(dg.POSTS, 1080, 1350, dg.D / 'MODELOS_EDITAVEIS/modelos_publicacoes_1080x1350.pptx'); deck(dg.STORIES, 1080, 1920, dg.D / 'MODELOS_EDITAVEIS/modelos_stories_1080x1920.pptx')
