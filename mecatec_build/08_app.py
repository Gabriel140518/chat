"""Monta o sistema de orçamentos (HTML único, offline), ícones e manifesto PWA."""
import base64, io, json, re, sys
from pathlib import Path
import cairosvg
from fontTools import subset
from fontTools.ttLib import TTFont
import mtc
A = Path(__file__).parent; DEST = mtc.RAIZ / '08_ORCAMENTOS' / 'APLICATIVO'; DEST.mkdir(parents=True, exist_ok=True)
CAR = ''.join(chr(c) for c in range(32, 127)) + ''.join(chr(c) for c in range(0xA0, 0x100)) + '·÷×“”‘’…'
def woff(f):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'tnum', 'mark', 'ccmp']; t = TTFont(A / 'fontes' / f'{f}.ttf'); s = subset.Subsetter(o); s.populate(text=CAR); s.subset(t); t.flavor = 'woff2'; b = io.BytesIO(); t.save(b); return base64.b64encode(b.getvalue()).decode()
FAM = {'Sora': [300, 400, 500, 600], 'Inter': [400, 500, 600], 'JetBrains Mono': [400, 500]}
def fontes(): return ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-display:block;src:url(data:font/woff2;base64,{woff(n.replace(' ', '') + '-' + str(w))}) format('woff2')}}" for n, ws in FAM.items() for w in ws)
def paths(n, e):
    s = mtc.inline(n, e, '', ''); w, h = re.search(r'viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"', s).groups(); p = re.findall(r'<path fill="(#\w+)" d="([^"]+)"', s); assert len(p) == s.count('<path'), n; return dict(w=float(w), h=float(h), p=p)
def icone(tam, dest, zona=.62):
    """Ícone do aplicativo: fundo opaco (o sistema aplica o arredondamento)."""
    q = 1024; w = q * zona; h = w / 2; x, y = (q - w) / 2, (q - h) / 2
    inner = re.sub(r'<svg[^>]*>', f'<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 240 120">', mtc.inline('simbolo_reduzido' if tam < 96 else 'simbolo', 'metalico', '', ''), count=1)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {q} {q}"><defs><linearGradient id="bg" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#22262C"/><stop offset=".55" stop-color="#0E1013"/><stop offset="1" stop-color="#08090B"/></linearGradient></defs><rect width="{q}" height="{q}" fill="url(#bg)"/><path d="M768 0H1024V1024H512Z" fill="#FFFFFF" fill-opacity=".028"/>{inner}</svg>'
    if str(dest).endswith('.svg'): Path(dest).write_text(s)
    else: cairosvg.svg2png(s.encode(), write_to=str(dest), output_width=tam, output_height=tam)
def montar():
    marca = dict(telefone=mtc.DADOS['telefone'], principal=mtc.inline('principal_institucional', 'metalico', '', ''), horizontal=mtc.inline('horizontal', 'metalico', '', ''), simbolo=mtc.inline('simbolo', 'prata', '', ''), doc=paths('horizontal_institucional', 'prata'), sim=paths('simbolo', 'prata'))
    t = (A / 'app/index.tpl.html').read_text(); r = {'/*FONTES*/': fontes(), '/*CSS*/': (A / 'app/app.css').read_text(), '/*LOGO_PRINCIPAL*/': mtc.inline('principal_institucional', 'metalico', '', ''), '/*MARCA*/': json.dumps(marca, ensure_ascii=False).replace('</', '<\\/'), '/*JS*/': (A / 'app/app.js').read_text()}
    for k, v in r.items(): t = t.replace(k, v)
    (DEST / 'index.html').write_text(t)
    for n in (180, 192, 512): icone(n, DEST / f'icone-{n}.png')
    (DEST / 'manifest.webmanifest').write_text(json.dumps(dict(name='MECATEC Orçamentos', short_name='MECATEC', lang='pt-BR', start_url='./', scope='./', display='standalone', orientation='portrait', background_color='#08090B', theme_color='#08090B', icons=[dict(src=f'icone-{n}.png', sizes=f'{n}x{n}', type='image/png', purpose=p) for n in (192, 512) for p in ('any', 'maskable')]), ensure_ascii=False, indent=1))
    (DEST / 'sw.js').write_text("const C='mecatec-v2',F=['./','index.html','manifest.webmanifest','icone-180.png','icone-192.png','icone-512.png'];\nself.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));\nself.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));\nself.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(fetch(e.request).then(r=>{const c=r.clone();if(r.ok&&new URL(e.request.url).origin===location.origin)caches.open(C).then(k=>k.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});\n")
    print('app', (DEST / 'index.html').stat().st_size // 1024, 'KB')
if __name__ == '__main__': montar()
