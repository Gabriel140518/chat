"""Recortes em 300 dpi para o manual: refaz so a faixa visivel de cada imagem de pagina inteira.
Uso: python 3d/k_alta.py nome ... (capa, oficina, fachada)"""
import sys, importlib, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import cena
from cena import *
DEST = Path(__file__).resolve().parent.parent / 'alta'; DEST.mkdir(exist_ok=True)
# nome: modulo, funcao, proporcao original (l, a), caixa na pagina em px (l, a), posicao vertical e horizontal do recorte (css), amostras
T = dict(capa=('a_marca', 'simbolo_metal', 2400, 1350, 1123, 794, 0, .5, 26), oficina=('f_arquitetura', 'oficina', 2100, 1200, 1123, 262, .5, .58, 40), fachada=('f_arquitetura', 'fachada_media', 2100, 1200, 1123, 0, .5, 0, 34))
CAIXA = {}
def faz(nome, alt=None, posy=None, dpi=300):
    mod, fn, W0, H0, cw, ch, px, py, spp = T[nome]; ch = alt or ch; py = py if posy is None else posy; k = max(cw / W0, ch / H0); vw, vh = cw / k / W0, ch / k / H0; x0 = (1 - vw) * px; y0 = (1 - vh) * py; larg = 297 / 25.4 * dpi * (cw / 1123) / vw
    def f(dest, w=0, h=0, amostras=0, exp=0, pct=None):
        sc = bpy.context.scene; r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = round(larg), round(larg * H0 / W0), 100; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x0 + vw, 1 - y0 - vh, 1 - y0; sc.cycles.samples = int(os.environ.get('MTC_SPP', spp)); sc.cycles.adaptive_threshold = .03; sc.view_settings.exposure = exp
        r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 93; r.filepath = str(DEST / f'{nome}.jpg'); t = time.time(); bpy.ops.render.render(write_still=True); print('>> alta', nome, round(larg), round(time.time() - t), 's', flush=True)
    m = importlib.import_module(mod); m.render = f; cena.render = f; getattr(m, fn)()
if __name__ == '__main__':
    for a in sys.argv[1:]: p = a.split(':'); faz(p[0], *(float(v) for v in p[1:]))
