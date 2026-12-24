"""Confere se alguma composição tem arte fora da própria caixa (corte na exportação)."""
import io, sys; sys.path.insert(0, '.'); import mtc, cairosvg, numpy as np
from PIL import Image
ruim = 0
for n in mtc.COMPOSICOES:
    b = mtc.limites(mtc.composicao(n)); w, h = b[2] - b[0], b[3] - b[1]; mg = max(w, h) * .05
    a = np.asarray(Image.open(io.BytesIO(cairosvg.svg2png(mtc.svg(n, 'mono_preto', margem=mg).encode(), output_width=1600))).convert('RGBA'))[..., 3]; k = 1600 / (w + 2 * mg); ys, xs = np.where(a > 40); r = [(xs.min() / k - mg), (ys.min() / k - mg), (xs.max() + 1) / k - mg - w, (ys.max() + 1) / k - mg - h]
    f = max(-r[0], -r[1], r[2], r[3]); ruim += f > .012 * h; print(f'{"FORA" if f > .012 * h else "ok  "} {n:32s} caixa {w:.1f} x {h:.1f}  sobra esq {r[0]:.2f} topo {r[1]:.2f} dir {r[2]:.2f} base {r[3]:.2f}')
sys.exit(int(ruim))
