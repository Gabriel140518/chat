"""Vídeo da marca: compõe quadro a quadro a partir dos passes de luz, das imagens 3D e da rotação do motor.
uso: filme.py <h|v> <pasta de trabalho> folha <saida.jpg> t1 t2 ...      (confere alguns instantes)
     filme.py <h|v> <pasta de trabalho> filme <saida.mkv>                (gera o vídeo sem som, em paralelo)
     filme.py <h|v> <pasta de trabalho> capa <saida.jpg>
A pasta de trabalho tem: ab_h, ab_v (abertura), fachada, oficina (luzes em separado), z (profundidade), turbo (laço), ronco.json."""
import sys, json, subprocess, importlib.util, functools, os
from pathlib import Path
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
cv2.setNumThreads(1)
RAIZ = Path(__file__).resolve().parents[2] / 'MECATEC_PREMIUM'; FONTES = Path.home() / '.fonts'
FMT, TR = sys.argv[1], Path(sys.argv[2]); V = FMT == 'v'; W, H = (1080, 1920) if V else (1920, 1080); FPS = 30
# ------------------------------------------------ tempo: 104 bpm, cortes no compasso
B = 60 / 104; bar = lambda n: 9.40 + n * 4 * B
TB, TC, TT = bar(0), bar(1), bar(2)                     # traço do eixo, logotipo cheio, montagem
TO, TV, TA, TJ = bar(6), bar(7), bar(8), bar(9.5)       # oficina, veículo, aplicativo, objetos
TF, TS, TL, FIM = bar(12), bar(14), bar(15), bar(17)    # letreiro acende, faróis de volta, assinatura, fim
OBJ = [TJ + n * B for n in (0, 2, 4, 6)]; TF0 = TF - B  # jaqueta, chaveiro, kit, recepção; fachada escura um tempo antes
TROCAS = (7.47, 8.58); RONCO2 = (TS + .02, 2.98)        # trocas de marcha; (instante no vídeo, instante no ronco) do final
hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
PRETO, GRAF, PRATA, PRATA_C, OURO, OURO_E, BRANCO = map(hexa, ('#08090B', '#17191D', '#C7CBD0', '#E8EAED', '#C6A66A', '#927343', '#F7F7F5'))
lim = lambda x, a, b: min(max((x - a) / (b - a), 0.), 1.)
sua = lambda x: x * x * (3 - 2 * x)
sai = lambda x, p=3: 1 - (1 - x) ** p
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
# ------------------------------------------------ leitura e cor
def le(p):
    import OpenEXR
    with OpenEXR.File(str(p)) as f:
        ch = f.channels()
        for k in ('RGBA', 'RGB'):
            if k in ch: return np.ascontiguousarray(np.asarray(ch[k].pixels)[..., :3].astype(np.float32))
        return np.dstack([np.asarray(ch[c].pixels) for c in 'RGB']).astype(np.float32)
@functools.lru_cache(1)
def agx():
    import PyOpenColorIO as O
    base = Path(list(importlib.util.find_spec('bpy').submodule_search_locations)[0]); cfg = O.Config.CreateFromFile(str(next(base.glob('*/datafiles/colormanagement/config.ocio'))))
    vp = O.LegacyViewingPipeline(); vp.setDisplayViewTransform(O.DisplayViewTransform(src='Linear Rec.709', display='sRGB', view='AgX')); vp.setLooksOverrideEnabled(True); vp.setLooksOverride('AgX - Medium High Contrast'); return vp.getProcessor(cfg).getDefaultCPUProcessor()
def revela(m, exp=0.):
    a = np.ascontiguousarray(m * np.float32(2 ** exp)); agx().applyRGB(a); return np.clip(a, 0, 1)
def soma(passes, g):
    m = np.zeros_like(next(iter(passes.values())))
    for k, v in g.items():
        if v > 1e-3 and k in passes: m = cv2.scaleAdd(passes[k], float(v), m)
    return m
# ------------------------------------------------ texto
@functools.lru_cache(400)
def glifo(partes, px, track=0.):
    """partes: ((texto, fonte), ...). Devolve máscara 0..1 desenhada em 3x e reduzida."""
    K = 3; x = 4 * K; fs = [ImageFont.truetype(str(FONTES / f'{f}.ttf'), px * K) for _, f in partes]; asc = max(f.getmetrics()[0] for f in fs); alt = asc + max(f.getmetrics()[1] for f in fs); pos = []
    for (t, _), f in zip(partes, fs):
        if track:
            for i, c in enumerate(t): pos.append((x, c, f)); x += f.getlength(t[:i + 1]) - f.getlength(t[:i]) + track * px * K
        else: pos.append((x, t, f)); x += f.getlength(t)
    im = Image.new('L', (int(x) + 5 * K, alt)); d = ImageDraw.Draw(im)
    for xx, t, f in pos: d.text((xx, asc), t, font=f, fill=255, anchor='ls')
    return np.asarray(im.resize((im.width // K, im.height // K), Image.LANCZOS), np.float32) / 255
def poe(F, A, cor, x, y, a=1.):
    """Pinta a máscara A na cor dada, com posição fracionária e recorte nas bordas."""
    if a <= .003: return F
    ix, iy = int(np.floor(x)), int(np.floor(y)); h, w = A.shape; A = cv2.warpAffine(A, np.float32([[1, 0, x - ix], [0, 1, y - iy]]), (w + 1, h + 1)); h, w = A.shape
    x0, y0, x1, y1 = max(ix, 0), max(iy, 0), min(ix + w, W), min(iy + h, H)
    if x1 <= x0 or y1 <= y0: return F
    m = A[y0 - iy:y1 - iy, x0 - ix:x1 - ix, None] * a; F[y0:y1, x0:x1] = F[y0:y1, x0:x1] * (1 - m) + cor * m; return F
def linha(F, t, partes, px, x, y, t0, t1=1e9, cor=BRANCO, track=0., centro=False, a=1.):
    """Linha que sobe de trás de uma borda invisível e some rápido na saída."""
    if t < t0 or t >= t1: return F
    A = glifo(partes, px, track); e = sai(lim(t, t0, t0 + .62), 4); dy = A.shape[0] * .9 * (1 - e)
    if dy > .05: A = cv2.warpAffine(A, np.float32([[1, 0, 0], [0, 1, dy]]), (A.shape[1], A.shape[0]))
    return poe(F, A, cor, x - A.shape[1] / 2 if centro else x - 4, y, a * sua(lim(t, t0, t0 + .28)) * (1 - lim(t, t1 - .16, t1)))
LV, SB, MN, IN = 'Sora-300', 'Sora-600', 'JetBrainsMono-500', 'Inter-400'
# ------------------------------------------------ abertura
class Abre:
    def __init__(s):
        s.p = {f.stem: le(f) for f in sorted((TR / f'ab_{FMT}').glob('*.exr'))}; j = json.loads((TR / 'ronco.json').read_text()); s.rpm, s.ac, s.ma = (np.array(j[k], float) for k in ('rpm', 'acel', 'marcha')); s.n = np.arange(len(s.rpm)) / j['fps']
        tt = np.arange(5.6, 9.6, 1 / 240); v = (2.2 + 13 * np.clip((tt - 5.6) / 3.4, 0, 1) ** 1.25) * (.55 + .55 * np.interp(tt, s.n, s.rpm) / 7500); s.tt, s.fase = tt, np.cumsum(v) / 240
        s.vin = (1 - .42 * np.clip(np.hypot((XX - W / 2) / (W * .62), (YY - H * .47) / (H * .66)) - .35, 0, 1) ** 1.6)[..., None]
        if V: s.vin = s.vin * np.clip(1 - .72 * np.clip((YY - H * .60) / (H * .30), 0, 1), .2, 1)[..., None]
    def em(s, a, t): return float(np.interp(t, s.n, a))
    def ganhos(s, t):
        """Traduz rotação e acelerador em luz."""
        r, a = s.em(s.rpm, t) / 7500, s.em(s.ac, t); g = {}
        if t < .5: return {'fundo': .10 * lim(t, .1, .5)}, r, a
        if t < 1.12: far = lim(t, .5, .6) * (.008 + .022 * (.5 + .5 * np.sin(2 * np.pi * 6.5 * (t - .5)))); con = 0.; k = 0.    # partida: a tensão cai a cada compressão
        else:
            k = 1 - np.exp(-(t - 1.12) / .09); far = k * (.050 + .04 * np.exp(-(t - 1.12) / .35)) + .50 * r ** 1.8 * (.35 + .65 * a); con = sua(lim(t, 1.12, 2.1)) * (.40 + .60 * r ** .8)
        if t >= 5.6:
            far = .10 + .42 * r * (.45 + .55 * a) + .25 * lim(t, 7.6, 9)
            for tc in TROCAS: far *= 1 - .6 * np.exp(-((t - tc) / .05) ** 2); far += .35 * (t > tc + .06) * np.exp(-max(t - tc - .06, 0) / .10)
        g.update(farois=far, contra=con, fundo=.10 + .75 * k * sua(lim(t, 1.2, 2.6)) * (.45 + .55 * r)); w = np.zeros(11); tri = lambda x: np.clip(1 - np.abs(x), 0, 1)
        if 3.15 <= t < 4.42: w = tri((np.arange(11) - (-2 + 14 * sua(lim(t, 3.18, 4.38)))) / 1.5) * .95 * r ** .7                           # acelerada 1: a luz varre o M
        elif 4.42 <= t < 5.6: w = tri((np.arange(11) - (12 - 14 * sua(lim(t, 4.45, 5.5)))) / 1.6) * .95 * r ** .7
        elif t >= 5.6:                                                                                                                 # arrancada: luzes nascem no centro e passam pelos dois lados
            d = np.abs(np.arange(11) - 5.); P = 7.4
            for q in np.linspace(0, .5 / FPS, 5): f = np.interp(t - q, s.tt, s.fase); w += tri(((d - f + 1.2 + P / 2) % P - P / 2) / 1.1) / 5
            w *= (.28 + .34 * r) * lim(t, 5.6, 6.0) * np.array([1.5, 1.35, 1.15, 1, .8, .62, .8, 1, 1.15, 1.35, 1.5]); g['contra'] = .55 + .45 * r
            for tc in TROCAS: w *= 1 - .5 * np.exp(-((t - tc) / .05) ** 2)
        g.update({f'tira{i:02d}': float(w[i]) for i in range(11)}); return g, r, a
    def quadro(s, t, fim=False):
        """fim=True: volta dos faróis na assinatura, com a acelerada 1 do mesmo ronco."""
        tr = t if not fim else RONCO2[1] + (t - RONCO2[0]); g, r, a = s.ganhos(tr)
        if fim: k = sua(lim(t, TS, TS + .10)); g = {n: v * k for n, v in g.items()}
        m = soma(s.p, g); esc = W / 1920 if not V else .75; amp = (.45 + 3.0 * r ** 1.5) * esc if tr > .5 else 0; dx = amp * (np.sin(tr * 46.1) * .6 + np.sin(tr * 71.7 + 1) * .4) * .55; dy = amp * (np.sin(tr * 53.3 + 2) * .6 + np.sin(tr * 83.9) * .4)
        z = 1.012 + .030 * lim(t, .5, 5.6) if not fim else 1.03 + .03 * lim(t, TS, TL); b = 0.
        if t >= 5.6 and not fim:
            u = lim(t, 5.6, 8.95); z = 1.042 + .20 * u ** 2; b = .002 + .034 * u ** 1.8
            for tc in TROCAS: z -= .016 * (t > tc) * np.exp(-max(t - tc, 0) / .09)
            if t > 8.95: q = lim(t, 8.95, 9.2); z *= np.exp(2.0 * q ** 1.4); b = .05 + .30 * q
        n = 1 if b < .003 else 6 if b < .012 else 12 if b < .06 else 22; cx, cy = W / 2, H * (.47 if not V else .40); o = np.zeros_like(m)
        for i in range(n): zz = z * (1 + b * i / n); o += cv2.warpAffine(m, np.float32([[zz, 0, cx * (1 - zz) + dx], [0, zz, cy * (1 - zz) + dy]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101) / n
        q = cv2.resize(o, (W // 4, H // 4), interpolation=cv2.INTER_AREA); hi = np.clip(q - .9, 0, 14); gl = .10 * cv2.GaussianBlur(hi, (0, 0), 5) + .10 * cv2.GaussianBlur(hi, (0, 0), 22) + .16 * cv2.GaussianBlur(hi, (0, 0), sigmaX=60, sigmaY=.9) * np.float32([1, .86, .62]); o += cv2.resize(gl, (W, H), interpolation=cv2.INTER_LINEAR); o *= s.vin; ex = 0.
        if t > 8.9 and not fim: ex = 2.6 * lim(t, 8.95, 9.13)
        F = revela(o, ex)
        if t > 9.12 and not fim: F *= 1 - sua(lim(t, 9.12, 9.36))
        if fim: F *= 1 - sua(lim(t, TL - .42, TL - .06))
        return F
class Giro:
    """Régua técnica da marca usada como conta-giros."""
    def __init__(s):
        s.x0, s.x1, s.y = (110, 970, 1420) if V else (430, 1490, 948); K = 4; w, h = s.x1 - s.x0 + 60, 100; s.ox, s.oy = s.x0 - 30, s.y - 90; f = ImageFont.truetype(str(FONTES / f'{MN}.ttf'), 24 * K); s.cam = []; s.base = (.80 * np.exp(-((YY - s.y + 8) / (105 if V else 78)) ** 4) * np.clip((W * .5 - np.abs(XX - W / 2)) / (W * .10), 0, 1))[..., None]
        for alto in (False, True):
            im = Image.new('L', (w * K, h * K)); d = ImageDraw.Draw(im)
            for i in range(81):
                if (i >= 70) != alto: continue
                x = (30 + (s.x1 - s.x0) * i / 80) * K; hh = 34 if i % 10 == 0 else 22 if i % 5 == 0 else 13; d.rectangle((x - .95 * K, (90 - hh) * K, x + .95 * K, 90 * K), fill=255 if i % 10 == 0 else 190 if i % 5 == 0 else 130)
                if i % 10 == 0: d.text((x, (90 - 46) * K), str(i // 10), font=f, fill=235, anchor='ms')
            s.cam.append(np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255)
    def pinta(s, F, rpm, marcha, a):
        if a <= .003: return F
        F *= 1 - s.base * a; poe(F, s.cam[0], PRATA, s.ox, s.oy, a); poe(F, s.cam[1], OURO, s.ox, s.oy, a); xp = s.x0 + (s.x1 - s.x0) * min(rpm, 8000) / 8000
        h, w = 130, s.x1 - s.x0 + 80; ox, oy = s.x0 - 40, s.y - 66; M = np.zeros((h, w), np.uint8); p = lambda *q: np.int32([[round((x - ox) * 16), round((y - oy) * 16)] for x, y in q])
        cv2.fillConvexPoly(M, p((xp - 2, s.y - 44), (xp + 2, s.y - 44), (xp + 2, s.y + 6), (xp - 2, s.y + 6)), 255, cv2.LINE_AA, 4); cv2.fillConvexPoly(M, p((xp, s.y + 6), (xp + 13, s.y + 31), (xp - 13, s.y + 31)), 255, cv2.LINE_AA, 4); cv2.fillConvexPoly(M, p((s.x0, s.y + .4), (xp, s.y + .4), (xp, s.y + 3.4), (s.x0, s.y + 3.4)), 200, cv2.LINE_AA, 4)
        M = M.astype(np.float32) / 255; poe(F, cv2.GaussianBlur(M, (0, 0), 7), OURO, ox, oy, a * .55); poe(F, M, OURO * 1.12, ox, oy, a)
        n = glifo(((f'{int(round(rpm / 50) * 50):,}'.replace(',', '.'), MN),), 50); m = glifo((('N' if marcha < 0 else str(int(marcha) + 1), MN),), 50); r1, r2 = glifo((('RPM', MN),), 19, .14), glifo((('MARCHA', MN),), 19, .14)
        if V: poe(F, n, BRANCO, s.x1 - n.shape[1] + 4, s.y + 46, a); poe(F, r1, PRATA, s.x1 - r1.shape[1] + 6, s.y + 108, a * .8); poe(F, m, BRANCO, s.x0 - 4, s.y + 46, a); poe(F, r2, PRATA, s.x0 - 4, s.y + 108, a * .8)
        else: poe(F, n, BRANCO, s.x1 + 46, s.y - 62, a); poe(F, r1, PRATA, s.x1 + 48, s.y + 2, a * .8); poe(F, m, BRANCO, s.x0 - 46 - m.shape[1], s.y - 62, a); poe(F, r2, PRATA, s.x0 - 42 - r2.shape[1], s.y + 2, a * .8)
        return F
# ------------------------------------------------ logotipo
class Logo:
    def __init__(s, larg, cy, nome='mecatec_principal_institucional_metalico'):
        im = Image.open(RAIZ / f'01_LOGOTIPOS/PNG/{nome}.png').convert('RGBA'); s.q = 1.3; h = round(im.height * larg / im.width); L = np.asarray(im, np.float32) / 255; L[..., :3] *= L[..., 3:]; s.L = cv2.resize(L, (round(larg * s.q), round(h * s.q)), interpolation=cv2.INTER_AREA); s.w, s.h, s.cy = larg, h, cy
        l = s.L[..., 3].max(1) > .05; b = []; i = 0
        while i < len(l):
            if l[i]:
                j = i
                while j < len(l) and l[j]: j += 1
                b.append((i / len(l), j / len(l))); i = j
            i += 1
        s.faixas = b; o = s.L[..., 0] - s.L[..., 2]; s.ouro = np.clip((o - .06) / .10, 0, 1); s.ouro[int(b[0][1] * len(l)) + 2:] = 0        # só as lâminas do símbolo
        r = np.hypot((XX - W / 2) / (W * (.42 if not V else .75)), (YY - cy) / (H * (.52 if not V else .34))); s.fundo = PRETO + np.exp(-r[..., None] ** 2 * 1.6) * np.float32([.050, .053, .060])
    def camada(s, z):
        k = z / s.q; M = np.float32([[k, 0, W / 2 - s.L.shape[1] / 2 * k], [0, k, s.cy - s.L.shape[0] / 2 * k]]); return cv2.warpAffine(s.L, M, (W, H), flags=cv2.INTER_LINEAR), cv2.warpAffine(s.ouro, M, (W, H), flags=cv2.INTER_LINEAR)
    def yf(s, v, z): return s.cy + (v - .5) * s.h * z
    def varre(s, u, sig=70): return np.exp(-(((XX - W / 2) + (YY - s.cy) * .25 - (-.75 + 1.5 * u) * s.w) / (sig * s.w / 980)) ** 2)[..., None]
    def abre(s, t):
        z = 1.0 + .035 * lim(t, TB, TT); C, O = s.camada(z); F = s.fundo * sua(lim(t, TB, TC)); ys0, ys1 = s.yf(s.faixas[0][0], z), s.yf(s.faixas[0][1], z); yn0, yn1 = s.yf(s.faixas[1][0], z), s.yf(s.faixas[1][1], z); cx = W / 2; hn = yn1 - yn0
        simb = YY < (ys1 + yn0) / 2; desc = YY > yn1 + hn * .22; nome = ~simb & ~desc
        ab = sai(lim(t, TB + .42, TB + 1.75), 4) * s.w * .56 * (t > TB + .42); d = np.abs(XX - cx); borda = np.clip((ab - d) / 46, 0, 1) if ab > 0 else np.zeros_like(d); luz = 1 + 1.6 * np.exp(-((d - ab) / 70) ** 2) * (1 - lim(t, TB + 1.3, TB + 1.8))
        A = np.where(nome, borda, 0.); G = np.where(nome, luz, 1.)
        if t >= TC - .02:
            lam = lim(t, TC - .02, TC + .05); pr = sua(lim(t, TC + .06, TC + .55)); A = np.where(simb, O * lam + (1 - O) * pr, A); G = np.where(simb, 1 + O * 1.5 * np.exp(-max(t - TC, 0) / .35), G); A = np.where(desc, sua(lim(t, TC + .40, TC + .95)), A)
        G = G[..., None] + .85 * s.varre(lim(t, TC + .55, TC + 1.75)) * (t > TC + .5); a = (C[..., 3] * A)[..., None]; F = F * (1 - a) + np.clip(C[..., :3] * A[..., None] * G, 0, 1.15)
        cr = sai(lim(t, TB, TB + .40), 4); sm = 1 - sua(lim(t, TB + 1.0, TB + 1.9)); my = (yn0 + yn1) / 2; hl = hn * 1.05 * cr                                                                  # o eixo
        if sm > 0 and cr > 0: v = np.clip((hl - np.abs(YY - my)) / 6, 0, 1); F = F + ((np.clip(1.6 - d, 0, 1) * 1.0 + np.exp(-(d / 9) ** 2) * .28 + np.exp(-(d / 60) ** 2) * .05) * v * sm)[..., None] * OURO * 1.25
        if t >= TC: gl = cv2.GaussianBlur(cv2.resize(O * C[..., 3], (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 14); F = F + cv2.resize(gl, (W, H))[..., None] * OURO * 2.4 * np.exp(-(t - TC) / .55)
        return F
    def assina(s, t):
        z = 1 + .02 * lim(t, TL, FIM); C, O = s.camada(z); a = C[..., 3:] * sua(lim(t, TL - .02, TL + .10)); G = 1 + .9 * np.exp(-max(t - TL, 0) / .25) + .7 * s.varre(lim(t, TL + .7, TL + 2.0)); F = s.fundo * lim(t, TL - .1, TL + .3); F = F * (1 - a) + np.clip(C[..., :3] * sua(lim(t, TL - .02, TL + .10)) * G, 0, 1.15)
        gl = cv2.GaussianBlur(cv2.resize(O * C[..., 3], (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 14); return F + cv2.resize(gl, (W, H))[..., None] * OURO * 2.0 * np.exp(-max(t - TL, 0) / .5) * (t >= TL - .02)
# ------------------------------------------------ fotos com profundidade
AW, AH = (W, 1340) if V else (W, H)                                       # na vertical a foto ocupa o alto e o texto fica embaixo, dentro da área segura
@functools.lru_cache(6)
def foto(rel):
    p = TR / rel if (TR / rel).exists() else RAIZ / rel; return np.asarray(Image.open(p).convert('RGB'), np.float32) / 255
@functools.lru_cache(8)
def relevo(nome, h, w, foco):
    f = TR / 'z' / f'{nome}_z.exr'
    if not f.exists(): return None
    z = le(f)[..., 0]; z = np.where(z < 1e-3, z.max(), z); k = w / z.shape[1]; d = 1 / z; d = cv2.resize(d, (w, round(z.shape[0] * k)), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR); e = d.shape[0] - h
    if e > 0: d = d[e // 2:e // 2 + h]
    if d.shape[0] < h: d = cv2.copyMakeBorder(d, (h - d.shape[0]) // 2, h - d.shape[0] - (h - d.shape[0]) // 2, 0, 0, cv2.BORDER_REPLICATE)
    lo, hi = np.percentile(d, (4, 96)); fx, fy = int(foco[0] * w), int(foco[1] * h); c = np.median(d[max(fy - 40, 0):fy + 40, max(fx - 40, 0):fx + 40]); d = np.clip((d - c) / max(hi - lo, 1e-6), -1.5, 1.5); return cv2.GaussianBlur(cv2.dilate(d.astype(np.float32), np.ones((5, 5))), (0, 0), 5)
def camera(im, u, z0=1.10, z1=1.03, foco=(.5, .5), par=(0, 0), nome=None, pan=(0, 0), area=None):
    """Move a câmera dentro da imagem: aproximação, deslocamento e paralaxe pela profundidade (par em pixels)."""
    aw, ah = area or (AW, AH); h, w = im.shape[:2]; k = max(aw / w, ah / h); z = z0 + (z1 - z0) * u; vw, vh = aw / k / z, ah / k / z; cx = np.clip(foco[0] * w + pan[0] * (u - .5) * w, vw / 2, w - vw / 2); cy = np.clip(foco[1] * h + pan[1] * (u - .5) * h, vh / 2, h - vh / 2); x0, y0 = cx - vw / 2, cy - vh / 2
    D = relevo(nome, h, w, foco) if nome else None
    if D is None: return cv2.warpAffine(im, np.float32([[k * z, 0, -x0 * k * z], [0, k * z, -y0 * k * z]]), (aw, ah), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)
    X, Y = XX[:ah, :aw] / (k * z) + np.float32(x0), YY[:ah, :aw] / (k * z) + np.float32(y0); d = cv2.remap(D, X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); ax, ay = par[0] * (u - .5) / k, par[1] * (u - .5) / k
    d = cv2.remap(D, X + d * np.float32(ax), Y + d * np.float32(ay), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); return cv2.remap(im, X + d * np.float32(ax), Y + d * np.float32(ay), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101)
@functools.lru_cache(8)
def sombra(tipo):
    x, y = XX / W, YY / H
    if V: return np.where(YY < 940, 1, 1 - sua(np.clip((YY - 940) / 380, 0, 1)))[..., None].astype(np.float32)
    if tipo == 'canto': q = np.clip(1.15 - np.hypot(x / .66, (1 - y) / .72), 0, 1); return (1 - .88 * q * q * (3 - 2 * q))[..., None].astype(np.float32)
    if tipo == 'esq': q = np.clip((x - .385) / .23, 0, 1); return (q * q * (3 - 2 * q))[..., None].astype(np.float32)
    return np.ones((H, W, 1), np.float32)
def quadro_foto(im, dx=0):
    F = np.zeros((H, W, 3), np.float32); h, w = im.shape[:2]; F[:h, dx:dx + w] = im; return F
def corte(F, dt, forca=.55): return F * np.float32(1 + forca * np.exp(-dt / .07))       # abre um pouco mais claro a cada corte
class Cena:
    """Imagem com luzes separadas (oficina e fachada)."""
    def __init__(s, pasta):
        d = TR / pasta; s.foto = None
        if len(list(d.glob('*.exr'))) < (4 if pasta == 'oficina' else 3):                                                            # sem os passes grandes: foto final reacendida pela razão entre luzes em baixa
            d = TR / ('t' + pasta[0]); f = foto({'oficina': FT + 'foto_oficina_organizada.jpg', 'fachada': '05_FACHADA/mockup_fachada_media.jpg'}[pasta]); h = round(f.shape[0] * 1920 / f.shape[1]); s.foto = cv2.resize(f, (1920, h), interpolation=cv2.INTER_AREA)[(h - 1080) // 2:][:1080]
        s.p = {f.stem: cv2.resize(le(f), (1920, 1080)) for f in sorted(d.glob('*.exr'))}; s.exp = float((d / 'exposicao.txt').read_text()); s.c = {}
        if s.foto is not None: s.p = {k: cv2.GaussianBlur(v, (0, 0), 5) for k, v in s.p.items()}; s.todas = revela(soma(s.p, {k: 1. for k in s.p}), s.exp).max(2, keepdims=True) + .02
    def quadro(s, g):
        k = tuple(round(v, 3) for v in g.values())
        if k not in s.c:
            q = revela(soma(s.p, g), s.exp)
            if s.foto is not None: q = np.clip(s.foto * np.clip((q.max(2, keepdims=True) + .02) / s.todas, 0, 1.25), 0, 1)
            s.c = {k: q}
        return s.c[k]
def acende(t, t0):
    """Luminária que liga: um pulso, uma falha, estabiliza."""
    d = t - t0
    return 0. if d < 0 else .75 if d < .045 else .22 if d < .085 else 1 + .25 * np.exp(-(d - .085) / .12)
@functools.lru_cache(None)
def peca(n): return dict(abre=Abre, giro=Giro, logo=lambda: Logo(760, 800) if V else Logo(980, 520), fim=lambda: Logo(700, 700) if V else Logo(760, 420), oficina=lambda: Cena('oficina'), fachada=lambda: Cena('fachada'))[n]()
FT = '02_IDENTIDADE_VISUAL/DIRECAO_FOTOGRAFICA/'
MX, YL, YT = (80, 1226, 1276) if V else (120, 722, 770)                  # margem, etiqueta, título
def titulo(F, t, t0, t1, linhas, px, passo=1.22, y=None):
    y = YT if y is None else y
    for i, p in enumerate(linhas): linha(F, t, p, px, MX, y + i * px * passo, t0 + i * .11, t1)
    return F
def cena(t):
    if t < TB - .02:
        F = peca('abre').quadro(t); g = peca('giro'); ab = peca('abre'); return g.pinta(F, ab.em(ab.rpm, t), -1 if t < 5.62 else ab.ma[min(int(t * 60), len(ab.ma) - 1)], sua(lim(t, .55, .95)) * (1 - sua(lim(t, 8.78, 8.98))))
    if t < TT: return peca('logo').abre(t) * (1 - .0 * t)
    if t < TO:                                                            # medir antes de trocar: quatro serviços, um compasso cada
        n = int((t - TT) / (4 * B) + 1e-6); t0 = TT + n * 4 * B; u = (t - t0) / (4 * B); rot = ('TURBO DIESEL', 'DIAGNÓSTICO', 'INJEÇÃO ELETRÔNICA', 'FREIOS')[n]
        if n == 0: im = camera(foto(f'turbo/{int(round(t * FPS)) % 10:04d}.jpg'), sai(u, 2), 1.20, 1.06, (.56, .5))
        if n == 1: im = camera(foto(FT + 'foto_diagnostico_eletronico.jpg'), u, 1.05, 1.14, (.36 if V else .42, .5), (-34, 6), 'foto_diagnostico_eletronico', (.03, 0))
        if n == 2: im = camera(foto(FT + 'foto_injecao_diesel.jpg'), u, 1.10, 1.10, (.52, .5), (54, 0), 'foto_injecao_diesel', (.08, 0))
        if n == 3: im = camera(foto(FT + 'foto_sistema_de_freio.jpg'), u, 1.02, 1.12, (.56 if V else .5, .5), (-14, 5), 'foto_sistema_de_freio', (-.03, 0))
        F = corte(quadro_foto(im), t - t0) * sombra('canto'); linha(F, t, ((rot, MN),), 27, MX, YL - 6, t0 + .02, t0 + 4 * B, OURO, .14)
        return titulo(F, t, TT + .18, TO, ((('Medir antes', LV),), (('de trocar', SB),)), 84 if not V else 88)
    if t < TA:
        L = (((('Do turbo ao módulo', LV),), (('eletrônico, ', LV), ('no mesmo lugar', SB))) if not V else ((('Do turbo ao', LV),), (('módulo eletrônico,', LV),), (('no mesmo lugar', SB),)))
        if t < TV: c = peca('oficina'); g = dict(resto=.35 + .65 * sua(lim(t, TO, TO + 2 * B)), teto2=acende(t, TO), teto1=acende(t, TO + B), teto3=acende(t, TO + 2 * B)); im = camera(c.quadro(g), (t - TO) / (TV - TO), 1.00, 1.10, (.60 if V else .5, .52), (0, 0), 'foto_oficina_organizada'); F = quadro_foto(im)
        else: im = camera(foto(FT + 'foto_veiculo_em_manutencao.jpg'), (t - TV) / (TA - TV), 1.03, 1.10, (.66 if V else .56, .5), (-46, 0), 'foto_veiculo_em_manutencao', (.04, 0)); F = corte(quadro_foto(im), t - TV)
        return titulo(F * sombra('canto'), t, TO + 2.4 * B, TA, L, 64 if not V else 66)
    if t < TJ:
        u = (t - TA) / (TJ - TA); im = camera(foto('07_IDENTIDADE_DIGITAL/mockup_aplicativo_iphone.jpg'), u, 1.02, 1.09, (.5, .5), (-30, 0), 'mockup_aplicativo_iphone', (0, 0), (1380, H) if not V else None); F = corte(quadro_foto(im, 0 if V else 540), t - TA, .3) * sombra('esq')
        y = YT - 30 if V else 408; px = 70 if V else 66
        for i, (a, c) in enumerate((('Peça por peça.', LV), ('Hora por hora.', LV), ('Antes do serviço.', SB))): linha(F, t, ((a, c),), px, MX, y + i * px * 1.32, TA + (.25, 2 * B, 4 * B)[i], TJ)
        return F
    if t < TF0:
        n = max(i for i, a in enumerate(OBJ) if t >= a - 1e-6); f = (OBJ + [TF0])[n + 1]; u = (t - OBJ[n]) / (f - OBJ[n])
        a, k = [('03_UNIFORMES/mockup_jaqueta_trabalho.jpg', dict(z0=1.03, z1=1.09, foco=(.72 if V else .5, .46))), ('04_BRINDES/mockup_chaveiro_metalico.jpg', dict(z0=1.03 if V else 1.20, z1=1.09 if V else 1.26, foco=(.57 if V else .42, .62), par=(-44, 20), nome='mockup_chaveiro_metalico')), ('04_BRINDES/mockup_kit_entrega.jpg', dict(z0=1.02, z1=1.08, foco=(.5, .62), par=(36, -24), nome='mockup_kit_entrega')), ('05_FACHADA/mockup_recepcao.jpg', dict(z0=1.0, z1=1.08, foco=(.52, .5), par=(-30, 0), nome='mockup_recepcao'))][n]
        F = corte(quadro_foto(camera(foto(a), u, **k)), t - OBJ[n], .35) * sombra('canto'); return titulo(F, t, TJ + .12, TF0, ((('A mesma marca', LV),), (('em cada contato', SB),)), 64 if not V else 70)
    if t < TS:
        c = peca('fachada'); u = (t - TF0) / (TS - TF0); g = dict(ceu=1., letreiro=acende(t, TF), interior=.0 + 1. * sua(lim(t, TF + 2 * B, TF + 3.2 * B))); im = camera(c.quadro(g), u, 1.12 if not V else 1.0, 1.0 if not V else 1.04, (.47 if V else .5, .5), (-26, 0), 'mockup_fachada_media'); F = quadro_foto(im)
        if t > TS - .14: F *= 1 - lim(t, TS - .14, TS - .02)
        return F * (sombra('') if V else 1)
    if t < TL - .04: return peca('abre').quadro(t, True)
    F = peca('fim').assina(t); k = 1 - sua(lim(t, FIM - .75, FIM - .08)); cx = W / 2; y = 960 if V else 690
    if V: linha(F, t, (('Precisão e excelência', LV),), 52, cx, y, TL + .55, centro=True); linha(F, t, (('automotiva', SB),), 52, cx, y + 66, TL + .66, centro=True); linha(F, t, (('Linha leve e diesel leve', IN),), 30, cx, y + 158, TL + .95, cor=PRATA, centro=True)
    else: linha(F, t, (('Precisão e excelência ', LV), ('automotiva', SB)), 50, cx, y, TL + .55, centro=True); linha(F, t, (('Linha leve e diesel leve', IN),), 25, cx, y + 80, TL + .85, cor=PRATA, centro=True)
    cred = ('Imagens em simulação 3D. Veículo: Car Concept, Eric Chadwick, CC BY 4.0.', 'Trilha: The Complex, Kevin MacLeod, incompetech.com, CC BY 4.0.')
    for i, c in enumerate(cred): A = glifo(((c, IN),), 19 if V else 17); poe(F, A, PRATA, cx - A.shape[1] / 2, (1500 if V else 988) + i * 27, .62 * sua(lim(t, TL + 1.1, TL + 1.6)))
    return F * np.float32(k)
RU = np.random.default_rng(7).normal(0, 1, (H + 97, W + 97, 1)).astype(np.float32)
def quadro(i):
    F = cena(i / FPS); a, b = (i * 37) % 97, (i * 61) % 97; return (np.clip(F * 255 + RU[a:a + H, b:b + W] * 1.15, 0, 255) + .5).astype(np.uint8)
def trecho(a, b, arq):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', '-pix_fmt', 'yuv444p', arq], stdin=subprocess.PIPE)
    for i in range(a, b): p.stdin.write(quadro(i).tobytes())
    p.stdin.close(); assert p.wait() == 0
if __name__ == '__main__':
    modo, saida = sys.argv[3:5]
    if modo == 'folha':
        ts = [float(x) for x in sys.argv[5:]]; e = 480 / W if not V else 300 / W; c = 4 if not V else 7; w, h = int(W * e), int(H * e); S = np.zeros(((len(ts) + c - 1) // c * (h + 6), c * (w + 6), 3), np.uint8) + 60
        for i, t in enumerate(ts): y, x = divmod(i, c); S[y * (h + 6):y * (h + 6) + h, x * (w + 6):x * (w + 6) + w] = cv2.resize(quadro(round(t * FPS)), (w, h), interpolation=cv2.INTER_AREA)
        Image.fromarray(S).save(saida, quality=88)
    elif modo == 'capa':                                                   # imagem de capa: o M com os faróis acesos e o nome
        F = peca('abre').quadro(3.84); L = Logo(*((800, 1400) if V else (660, 940)), 'mecatec_tipografico_institucional_metalico'); C, _ = L.camada(1.); F *= 1 - .88 * np.exp(-((YY - L.cy) / (150 if V else 105)) ** 4)[..., None]; F = F * (1 - C[..., 3:]) + C[..., :3] * 1.08
        Image.fromarray((np.clip(F * 255 + RU[:H, :W], 0, 255) + .5).astype(np.uint8)).save(saida, quality=94)
    elif modo == 'trecho': trecho(int(sys.argv[5]), int(sys.argv[6]), saida)
    else:
        n = round(FIM * FPS); cortes = [0, round(5.6 * FPS), round(TB * FPS), round(TT * FPS), round(TO * FPS), round(TJ * FPS), round(TF0 * FPS), round(TS * FPS), n]; T = [(cortes[i], cortes[i + 1]) for i in range(len(cortes) - 1)]; T.sort(key=lambda x: -(x[1] - x[0])); arq = lambda a: f'{saida}.{a:05d}.mkv'; viv = []; fila = list(T)
        while fila or viv:
            viv = [p for p in viv if p.poll() is None or (p.returncode and sys.exit(f'falhou {p.args}'))]
            while fila and len(viv) < int(os.environ.get('MTC_PROC', 4)): a, b = fila.pop(0); viv.append(subprocess.Popen([sys.executable, __file__, FMT, str(TR), 'trecho', arq(a), str(a), str(b)]))
            import time; time.sleep(.5)
        lista = Path(saida + '.txt'); lista.write_text(''.join(f"file '{arq(a)}'\n" for a, _ in sorted(T))); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lista), '-c', 'copy', saida], check=True); [os.remove(arq(a)) for a, _ in T]; lista.unlink(); print(saida, n, 'quadros', round(n / FPS, 2), 's')
