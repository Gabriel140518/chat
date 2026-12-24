"""Mensagem de Natal, vertical, ~24 s. Só identidade visual: faróis do M, árvore em prata com lâminas douradas, letra caligráfica em metal,
triângulo do A que volta ao logotipo (aqui sem "PREMIUM", a pedido) e agradecimento assinado.
uso: natal.py <pasta> <ronco.wav> folha <saida.jpg> t...  |  som <saida.wav>  |  filme <saida.mp4> <som.wav>  |  capa <saida.jpg>"""
import sys; TRAB, RON, MODO, SAIDA, *RESTO = sys.argv[1:]; sys.argv = [sys.argv[0], 'v', TRAB, 'x', 'x']
import filme as f, numpy as np, cv2, subprocess, os
from filme import *
import letra as lt
BT = .42; m = lambda n, b=0: 2.2 + (3 * n + b) * BT                                      # compasso ternário; m(0) é a primeira nota
ACENDE = dict(lam1=m(0), lam2=m(0, 1.5), lam3=m(0, 2), lam4=m(1), topo=m(2)); SAI = m(8); FIM = 23.8; ZA = (.90, .955); TY = 635.                                    # zoom da árvore e altura do seu centro na tela
f.TS, f.TL, f.RONCO2 = 0., 2.2, (0., 2.55); f.TB, f.TC, f.TT = m(8) + .45, m(10), FIM
@functools.lru_cache(None)
def arv(): return {q.stem: le(q) for q in (TR / 'nt').glob('*.exr')}
@functools.lru_cache(None)
def neve(): r = np.random.default_rng(25); n = 130; d = r.uniform(.25, 1, n) ** 1.6; return r.uniform(0, W, n), r.uniform(0, H + 80, n), d, r.uniform(0, 6.28, n), r.random(n) < .4
def cai(F, t, a):
    if a <= .01: return F
    for x, y, d, p, g in zip(*neve()):
        s = 1.3 + 7 * d ** 2; X = (x + 26 * d * np.sin(t * .8 + p)) % W; Y = (y + t * (28 + 75 * d)) % (H + 80) - 40; k = int(3 * s) + 2; ix, iy = int(X), int(Y); x0, x1, y0, y1 = max(ix - k, 0), min(ix + k + 1, W), max(iy - k, 0), min(iy + k + 1, H)
        if x1 <= x0 or y1 <= y0: continue
        q = np.hypot(XX[y0:y1, x0:x1] - X, YY[y0:y1, x0:x1] - Y); F[y0:y1, x0:x1] += (np.clip((s - q) / (1 + .25 * s) + .5, 0, 1) * a * (.62 - .42 * d) * (.75 + .25 * np.sin(t * 2.3 + 3 * p)))[..., None] * (OURO * 1.2 if g else PRATA_C)
    return F
def arvore(t):
    p = arv(); g = {}; fim = 1 - sua(lim(t, SAI - .05, SAI + .75))
    for k, a in ACENDE.items():
        d = t - a
        if d >= 0: g[k] = (1 - np.exp(-d / .035)) * (.20 + .55 * np.exp(-d / .28) + .02 * np.sin(t * 2.1 + a * 9)) * (fim if k != 'topo' else (t < SAI) * 1.)
    r = sua(lim(t, m(2), m(4))); g['contra'] = .75 * r * fim; g['fundo'] = .9 * r * fim; pos = -1.4 + 6.8 * lim(t, m(2, .5), m(5)); w = np.clip(1 - np.abs(np.arange(5) - pos) / 1.2, 0, 1) * .42 + np.array([.10, .16, 0, .05, 0]) * lim(t, m(4), m(6)) * fim
    g.update({f'tira{i}': float(w[i]) for i in range(5)}); M = soma(p, g); z = ZA[0] + (ZA[1] - ZA[0]) * sua(lim(t, m(0), SAI)); M = cv2.warpAffine(M, np.float32([[z, 0, W / 2 * (1 - z)], [0, z, TY - 760 * z]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
    q = cv2.resize(M, (W // 4, H // 4), interpolation=cv2.INTER_AREA); hi = np.clip(q - .9, 0, 14); gl = .10 * cv2.GaussianBlur(hi, (0, 0), 5) + .12 * cv2.GaussianBlur(hi, (0, 0), 24) + .05 * cv2.GaussianBlur(hi, (0, 0), sigmaX=50, sigmaY=.9) * np.float32([1, .86, .62])
    F = revela(M + cv2.resize(gl, (W, H))); return F * (1 - .88 * sua(lim(t, m(1), m(2, 1))) * np.clip((YY - 1035) / 170, 0, 1)[..., None] ** 1.1), z
def triangulo(F, cx, yb, l, h, a):
    if a <= 0: return F
    M = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(M, np.int32([[round(x * 16), round(y * 16)] for x, y in ((cx - l, yb), (cx + l, yb), (cx, yb - h))]), 255, cv2.LINE_AA, 4); M = M.astype(np.float32) / 255; b = cv2.resize(cv2.GaussianBlur(cv2.resize(M, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 9), (W, H)); F = F + b[..., None] * OURO * a * 1.3; return F * (1 - M[..., None] * a) + M[..., None] * a * (OURO * .45 + BRANCO * .55)
@functools.lru_cache(None)
def LG(): return Logo(760, 590, os.path.relpath(TR / 'logo_natal', RAIZ / '01_LOGOTIPOS/PNG'))
@functools.lru_cache(None)
def letras():
    b = 1232; O = 'ouro'; P = 'prata'
    return dict(fn=lt.texto('Feliz Natal', 884, 532, b, P, 2.2), fl=lt.floreio([[(948, b - 2), (974, b - 14), (1006, b - 31), (1024, b - 5), (990, b + 46), (890, b + 74), (750, b + 70), (590, b + 50), (430, b + 52), (290, b + 82)] + [(142 + r * np.cos(a), b + 56 + r * np.sin(a)) for a, r in zip(np.radians(np.arange(68, 520, 30)), np.linspace(47, 11, 16))]], O, .95),
        bf=lt.texto('Boas Festas', 600, 540, b + 222, O, 1.1), an=lt.texto('e um Feliz  2027!', 700, 540, b + 356, P, 1.2), sa=lt.texto('Sincero agradecimento', 810, 540, 1000, P, 1.5), pc=lt.texto('pela confiança', 540, 540, 1118, P, .9),
        la=lt.laminas(540, 1212, 58, 150, 9, O), gc=lt.texto('Gustavo Cardoso', 780, 540, 1356, O, 1.5), ef=lt.texto('e família', 372, 540, 1476, O, .7), pf=lt.floreio([[(708, 1474), (730, 1464), (768, 1446), (786, 1470), (740, 1512), (640, 1528), (520, 1516), (410, 1514), (330, 1534)]], O, .6, g=(1.8, 6.5)))
@functools.lru_cache(None)
def alvo():
    L = LG(); C, _ = L.camada(1.); y0, y1 = int(L.yf(L.faixas[1][0], 1)), int(L.yf(L.faixas[1][1], 1)); o = (C[y0:y1 + 1, :, 0] - C[y0:y1 + 1, :, 2] > .15) & (np.abs(XX[y0:y1 + 1] - W / 2) < 60); ys, xs = np.nonzero(o); return y0 + ys.max() + 1., (xs.max() - xs.min() + 1) / 2, ys.max() - ys.min() + 1.
E0, G0 = m(2) - .05, m(10, 1)                                                               # começo das duas escritas
def cena(t):
    if t < 2.18: return f.peca('abre').quadro(t, True)
    nv = lim(t, m(2), m(4)) * (1 - .55 * lim(t, SAI, SAI + 1)) * (1 - lim(t, FIM - .7, FIM - .05))
    if t < SAI + .8: F, z = arvore(t)
    else: F, z = np.zeros((H, W, 3), np.float32), ZA[1]
    y0 = TY + (960 - 2.92 * 190.5 - 760) * ZA[1]; s = 190.5 * ZA[1]                          # base e escala do triângulo no topo
    if SAI <= t < SAI + .8: k = np.clip((.25 * s + 22 - np.abs(XX - W / 2)) / 10, 0, 1) * np.clip((y0 + 10 - YY) / 6, 0, 1) * np.clip((YY - y0 + .48 * s + 22) / 10, 0, 1); F = F * (1 - k * lim(t, SAI, SAI + .1))[..., None]
    if t >= f.TB: F = F + LG().abre(t)
    if t >= SAI:                                                                            # o topo da árvore desce e vira o triângulo do A
        e = sua(lim(t, SAI, SAI + .95)); yb, l, h = alvo(); q = [a + (b - a) * e for a, b in zip((y0, .25 * s, .48 * s), (yb, l, h))]; F = triangulo(F, W / 2, q[0], q[1], q[2], 1 - sua(lim(t, f.TB + .75, f.TB + 1.15)))
    F = cai(F, t, nv); L = letras(); s1 = 1 - sua(lim(t, SAI - .12, SAI + .3)); s2 = 1 - lim(t, FIM - .7, FIM - .1); fx = lambda a: -70 + 140 * (((t - a) / 3.4) % 1)
    for k, a in dict(fn=E0, fl=E0 + 2.12, bf=E0 + 2.75, an=E0 + 3.95).items(): F = L[k].pinta(F, revela, t, a, s1, fx(E0 + 1.2))
    for k, a in dict(sa=G0, pc=G0 + 1.4, la=G0 + 2.35, gc=G0 + 2.75, ef=G0 + 4.15, pf=G0 + 4.8).items(): F = L[k].pinta(F, revela, t, a, s2, fx(G0 + 2.2))
    linha(F, t, (('de', LV),), 40, W / 2, 1188, G0 + 2.45, centro=True, cor=PRATA_C, a=s2)
    return F * np.float32(1 - sua(lim(t, FIM - .7, FIM - .05)))
f.cena = cena
def som(arq):
    """Noite Feliz (Gruber, 1818, domínio público) em sinos, cordas suaves e baixo, tudo sintetizado aqui; antes, o ronco simulado do vídeo da marca."""
    from scipy.signal import fftconvolve, butter, sosfilt
    SR = 48000; N = int(FIM * SR); A = np.zeros((N, 2)); G = np.zeros((N, 2)); rng = np.random.default_rng(12); hz = lambda n: 440 * 2 ** ((n - 69) / 12)
    def poe(B_, x, t, g, pan=0.): i = int(t * SR); n = min(len(x), N - i); x = x if x.ndim == 2 else np.stack([x * np.sqrt(.5 - pan / 2), x * np.sqrt(.5 + pan / 2)], 1); B_[i:i + n] += x[:n] * g
    def sino(n, v=1., dur=3.2): t = np.arange(int(dur * SR)) / SR; h = hz(n); y = sum(a * np.sin(2 * np.pi * h * r * t + ph) * np.exp(-t / d) for r, a, d, ph in ((1, 1, 1.1, 0), (1.003, .35, .9, 1), (2, .42, .6, 0), (3.01, .16, .32, 0), (4.1, .10, .18, 0), (6.8, .05, .07, 0))); return y * v * np.minimum(t / .003, 1)
    # vozes levemente desafinadas entre si, com filtro que as deixa macias
    def cordas(n, dur):
        t = np.arange(int((dur + .9) * SR)) / SR; env = np.clip(t / .55, 0, 1) ** 1.3 * np.clip((dur + .9 - t) / .9, 0, 1) ** 1.3
        return np.stack([sum(np.sin(2 * np.pi * hz(n) * (1 + c * 1e-3) * k * t + rng.uniform(0, 6.28)) / k ** 1.9 for c in cs for k in range(1, 8)) for cs in ((-2.6, .7, 1.9), (-1.4, .3, 2.8))], 1) * env[:, None] / 3
    mel = [(0, 0, 79), (0, 1.5, 81), (0, 2, 79), (1, 0, 76), (2, 0, 79), (2, 1.5, 81), (2, 2, 79), (3, 0, 76), (4, 0, 86), (4, 2, 86), (5, 0, 83), (6, 0, 84), (6, 2, 84), (7, 0, 79), (8, 0, 86), (8, 2, 86), (9, 0, 89), (9, 1.5, 86), (9, 2, 83), (10, 0, 84), (11, 0, 88), (12, 0, 84), (12, 1, 79), (12, 2, 76), (13, 0, 79), (13, 1.5, 77), (13, 2, 74), (14, 0, 72)]
    for c, b, n in mel: poe(A, sino(n), m(c, b), .20, .15 * np.sin(n)); poe(A, sino(n - 12, .5), m(c, b), .20, -.2)
    ac = [(0, 4, (48, 55, 60, 64)), (4, 2, (43, 55, 59, 62)), (6, 2, (48, 55, 60, 64)), (8, 2, (43, 55, 59, 65)), (10, 2, (48, 55, 60, 64)), (12, 1, (43, 55, 60, 64)), (13, 1, (43, 53, 59, 62)), (14, 3, (48, 55, 60, 64, 67))]
    for c, d, ns in ac:
        for i, n in enumerate(ns): poe(A, cordas(n, d * 3 * BT), m(c) - .12, .055 if i else .13)
    for c in range(2, 14):
        ch = next(ns for a, d, ns in ac if a <= c < a + d)
        for b in range(3): poe(A, sino(ch[1:][(b + c) % 3] + 24, .5, 1.6), m(c, b + .5), .035, .5 * (-1) ** b)
    for t0, n in ((m(2), 96), (m(10), 96), (m(10) + .06, 103), (m(10) + .12, 108), (m(14), 96), (m(14) + .08, 103)): poe(A, sino(n, .5), t0, .07, .2)
    r = rng.normal(size=(int(2.6 * SR), 2)) * np.exp(-np.arange(int(2.6 * SR)) / SR * 6.9 / 2.6)[:, None]; r = sosfilt(butter(2, [180, 5200], 'band', fs=SR, output='sos'), r, axis=0); r /= np.sqrt((r ** 2).sum(0)); A = A + .42 * fftconvolve(A, r, axes=0)[:N]
    ron = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', '2.55', '-t', '1.82', '-i', RON, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float); ts = np.arange(len(ron)) / SR; ron = ron * (np.clip(ts / .06, 0, 1) * np.clip((1.8 - ts) / .35, 0, 1) ** 1.5)[:, None]; ron = np.vstack([ron, np.zeros((SR * 2, 2))]); poe(G, ron + .28 * fftconvolve(ron, r, axes=0)[:len(ron)], 0, .62)
    t = np.arange(int(1.6 * SR)) / SR; imp = np.sin(2 * np.pi * np.cumsum(38 + 60 * np.exp(-t / .05)) / SR) * np.exp(-t / .5); [poe(G, imp, x, .16) for x in (m(2), m(10))]
    rm = lambda x, a, b: np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()); A *= 10 ** (-17 / 20) / rm(A, m(2), m(14)); X = A + G; X *= np.clip((FIM - np.arange(N) / SR) / 1.1, 0, 1)[:, None] ** 1.2; print('rms ronco', round(20 * np.log10(rm(G, .5, 1.7)), 1), 'musica -17', 'pico', round(np.abs(X).max(), 2))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'volume=1.5dB,aresample=192000,alimiter=limit=0.84:attack=2:release=80:level=false,aresample=48000', '-c:a', 'pcm_s24le', arq], input=X.astype(np.float32).tobytes(), check=True); print(subprocess.run(['ffmpeg', '-nostats', '-i', arq, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1].split('LRA low')[0])
if __name__ == '__main__':
    if MODO == 'som': som(SAIDA)
    elif MODO == 'capa': Image.fromarray(quadro(round((m(7) + .6) * FPS))).save(SAIDA, quality=94)
    elif MODO == 'folha':
        T = [cv2.resize(quadro(round(float(x) * FPS)), (270, 480), interpolation=cv2.INTER_AREA) for x in RESTO]; T += [T[0] * 0] * (-len(T) % 7); Image.fromarray(np.vstack([np.hstack(T[i:i + 7]) for i in range(0, len(T), 7)])).save(SAIDA, quality=90)
    elif MODO == 'trecho': trecho(int(RESTO[0]), int(RESTO[1]), SAIDA)
    else:
        n = round(FIM * FPS); c = [n * i // 4 for i in range(5)]; P = [subprocess.Popen([sys.executable, __file__, TRAB, RON, 'trecho', f'{TRAB}/nt_{i}.mkv', str(c[i]), str(c[i + 1])]) for i in range(4)]; assert not any([p.wait() for p in P]); l = Path(TRAB) / 'nt.txt'; l.write_text(''.join(f"file '{TRAB}/nt_{i}.mkv'\n" for i in range(4)))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(l), '-i', RESTO[0], '-map', '0:v', '-map', '1:a', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'medium', '-crf', '18', '-x264-params', 'aq-mode=3', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '224k', '-movflags', '+faststart', '-metadata', 'title=MECATEC: Feliz Natal e boas festas', '-shortest', SAIDA], check=True); print(SAIDA, os.path.getsize(SAIDA))
