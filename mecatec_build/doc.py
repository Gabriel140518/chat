"""Base de documentos em PDF vetorial: tokens, componentes e montagem de páginas."""
import json, subprocess, html
from pathlib import Path
import mtc, icones
A = Path(__file__).parent; S = Path('/tmp/claude-0/s/418496236375/scratchpad/render'); S.mkdir(exist_ok=True); D = mtc.DADOS
CSS = """*{box-sizing:border-box;margin:0;padding:0}html{-webkit-print-color-adjust:exact}body{font:400 12px/1.5 Inter;color:#17191D;background:#F7F7F5}.pg{position:relative;overflow:hidden;page-break-after:always;break-after:page;background:#F7F7F5}.k{background:#08090B;color:#F7F7F5}.gf{background:#17191D;color:#F7F7F5}
.lg{display:block;width:100%;height:auto}h1,h2,h3,.s{font-family:Sora}.m{font-family:'JetBrains Mono'}.a{position:absolute}.o{color:#C6A66A}.od{color:#7A5F36}b,strong{font-weight:600}
.r{display:inline-block;width:20px;height:6px;background:#C6A66A;clip-path:polygon(0 0,100% 55%,96% 100%,4% 45%)}.mut{color:#5B616A}.k .mut,.gf .mut{color:#9BA1A9}"""
def pdf(nome, paginas, w, h, dest, css='', titulo='MECATEC'):
    f = S / f'{nome}.html'; f.write_text(f'<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>{titulo}</title><style>{CSS}.pg{{width:{w}px;height:{h}px}}@page{{size:{w}px {h}px;margin:0}}{css}</style></head><body>{"".join(paginas)}</body></html>')
    dest = Path(dest); dest.parent.mkdir(parents=True, exist_ok=True); l = S / f'{nome}.json'; l.write_text(json.dumps([dict(html=str(f), out=str(dest), w=w, h=h)])); q = subprocess.run(['node', str(A / 'render.js'), str(l)], capture_output=True, text=True); print(dest.name, len(paginas), 'pag', q.stdout.strip(), q.stderr.strip()[:400]); return dest
L = lambda n='horizontal', e='prata', st='': mtc.inline(n, e, st, 'lg')
