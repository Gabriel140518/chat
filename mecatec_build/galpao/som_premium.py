"""Mixagem da montagem premium do galpão: mesma abertura do vídeo da marca (ronco V8 simulado), trilha no compasso, efeitos sintetizados, seis cilindros simulado no Opala e, no final, pano e aperto de mãos sincronizados com o movimento medido nas cenas.
uso: som_premium.py <ronco_final.wav> <ronco_opala.wav> <The_Complex.mp3> <saida.wav>"""
import sys, re, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 60 / 104; bar = lambda n, k=0: 9.40 + n * 4 * B + k * B; TB, TC, TT, FIM = bar(0), bar(1), bar(2), bar(18); PORTAO = bar(5, 2); N = int(FIM * SR); T = np.arange(N) / SR; RNG = np.random.default_rng(3); M = np.zeros((N, 2))
def le(a, ini=0., dur=None): c = ['ffmpeg', '-v', 'error', '-ss', str(ini)] + (['-t', str(dur)] if dur else []) + ['-i', a, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def poe(x, t0, g=1.):
    i = int(round(t0 * SR)); j = max(0, -i); n = min(len(x) - j, N - i - j)
    if n > 0: M[i + j:i + j + n] += x[j:j + n] * g
curva = lambda x, a, b: .5 - .5 * np.cos(np.pi * np.clip((x - a) / (b - a), 0, 1)); filt = lambda x, f, tipo: sosfilt(butter(2, f, tipo, fs=SR, output='sos'), x, axis=0); ruido = lambda n: RNG.normal(size=(n, 2))
def sala(dur, corte=3500): n = int(dur * SR); t = np.arange(n) / SR; r = filt(ruido(n) * np.exp(-t * 6.9 / dur)[:, None], corte, 'low'); return r / np.sqrt((r ** 2).sum(0))
def impacto(): t = np.arange(int(2.6 * SR)) / SR; fr = 36 + 90 * np.exp(-t / .055); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .62) * (1 - np.exp(-t / .002)); b = filt(ruido(len(t)), 1800, 'low') * np.exp(-t / .045)[:, None]; x = np.stack([s, s], 1) * .62 + b * .55; return x + .55 * fftconvolve(x, sala(1.9, 900), axes=0)[:len(t)]
def rele(): t = np.arange(int(.30 * SR)) / SR; c = filt(ruido(len(t)), [900, 5200], 'band') * (np.exp(-t / .006) + .5 * np.exp(-np.abs(t - .021) / .004))[:, None]; h = (np.sin(2 * np.pi * 120 * t) + .5 * np.sin(2 * np.pi * 240 * t)) * np.exp(-t / .09) * (1 - np.exp(-t / .01)); return c * .5 + h[:, None] * .22
def passa(sobe=.55, desce=.26, dur=2.4, pico=1.6): n = int(dur * SR); s = np.arange(n) / SR - pico; w = ruido(n); e = lambda a, b: np.exp(-(np.where(s < 0, s / a, s / b)) ** 2)[:, None]; return filt(w, [250, 1500], 'band') * e(sobe, desce) + .5 * filt(w, [1500, 5200], 'band') * e(sobe * .55, desce * .6)
def metal(f0, dec=.35, n=7): t = np.arange(int(1.4 * SR)) / SR; q = RNG.uniform(.985, 1.015, n) * np.array([1, 2.76, 5.40, 8.93, 1.51, 3.9, 6.7])[:n]; s = sum(np.sin(2 * np.pi * f0 * k * t + p) * np.exp(-t / (dec / (1 + .35 * j))) / (1 + j) for j, (k, p) in enumerate(zip(q, RNG.uniform(0, 6, n))) if f0 * k < 15000); x = np.stack([s, np.roll(s, 23)], 1) * (1 - np.exp(-t / .0006))[:, None]; c = filt(ruido(len(t)), [2500, 9000], 'band') * np.exp(-t / .004)[:, None]; x = x * .5 + c * .4; return x + .30 * fftconvolve(x, sala(1.2, 6000), axes=0)[:len(t)]
ron = le(sys.argv[1]); poe(ron, 0, 1.)
# trilha: 76,175 s da música cai em TB, como no vídeo da marca; ela mesma esvazia nos compassos 10 e 11, onde entram a partida e as aceleradas do Opala
mus = le(sys.argv[3], 76.175 - .35, FIM - TB + .45); tm = np.arange(len(mus)) / SR + TB - .35; g = .66 * curva(tm, TB - .35, TB + .35) * (1 - curva(tm, FIM - 2.6, FIM - .05)); L = bar(11); g *= 1 + .28 * curva(tm, TT - .3, TT + .1); g *= 1 - .18 * (curva(tm, bar(12) - .1, bar(12) + .1) - curva(tm, bar(12, 1), bar(12, 2))); poe(mus * g[:, None], TB - .35)
poe(impacto(), TB, .20); poe(impacto(), TC, .46); n = int(1.5 * SR); s = np.arange(n) / n; poe(filt(ruido(n), [700, 6000], 'band') * (s ** 3.2)[:, None], TC - 1.5, .075)
# closes do Opala
poe(rele(), TT - .012, .42); poe(impacto(), TT, .38); [poe(impacto(), bar(2, k), .15) for k in (2, 3)]
# drone: passagem de ar, vento e portão
poe(passa(.40, .30), bar(3) - 1.6, .15); poe(impacto(), bar(3), .34); v = filt(ruido(N), [120, 700], 'band'); poe(v * (curva(T, bar(3) - .1, bar(3) + .5) * (1 - curva(T, PORTAO - .4, PORTAO + .5)))[:, None], 0, .040); poe(passa(), PORTAO - 1.6, .17); poe(impacto(), PORTAO, .26)
# peças: um toque de metal por corte
for k, (f, d) in enumerate(((2350, .30), (640, .22), (980, .50), (1750, .60))): poe(metal(f, d), bar(6, k), .050); poe(impacto(), bar(6, k), .17)
cl = metal(3100, .03)[:int(.05 * SR)] * np.exp(-np.arange(int(.05 * SR)) / SR / .010)[:, None]; [poe(cl, bar(6, 1) + q * B / 8, .045) for q in range(7)]
poe(passa(.40, .30), bar(7) - 1.6, .13); poe(impacto(), bar(7), .30); poe(passa(.7, .5, 3.0, 1.8), bar(9) - 1.8 - .1, .07)
# turbina: assobio que sobe; injeção: estalos curtos
n = int(2 * B * SR); t = np.arange(n) / SR; u = t / t[-1]; f = 1500 + 4300 * u ** 1.6; ph = 2 * np.pi * np.cumsum(f) / SR; w = (np.sin(ph) * .5 + np.sin(ph * 1.5 + 1) * .16) * (.25 + .75 * u) * np.exp(-((u - 1).clip(0)) * 9); ar = filt(ruido(n), [1800, 7000], 'band') * (.15 + .85 * u ** 1.5)[:, None]; tb = (np.stack([w, np.roll(w, 40)], 1) * .30 + ar * .55) * (curva(t, 0, .15) * (1 - curva(t, 2 * B - .10, 2 * B)))[:, None]; poe(tb + .4 * fftconvolve(tb, sala(1.2, 6000), axes=0)[:n], bar(12), .130)
q = filt(ruido(int(.05 * SR)), [1200, 7000], 'band') * np.exp(-np.arange(int(.05 * SR)) / SR / .0045)[:, None]; [poe(q * (.7 + .3 * (k % 4 == 0)), bar(12, 2) + k * B / 6, .11) for k in range(12)]; poe(impacto(), bar(12), .22); poe(impacto(), bar(12, 2), .12)
# Opala no escuro: grave que cresce, lanterna, partida e aceleradas (seis cilindros, 15% mais lento que a simulação)
i0, i1 = bar(10), bar(11); f = 41.; gr = np.sin(2 * np.pi * f * T) * .6 + np.sin(2 * np.pi * f * 1.5 * T + .7) * .25; gr = gr * curva(T, i0, i1 - .2) * (1 - curva(T, i1 - .05, i1 + .05)) * (.85 + .15 * np.sin(2 * np.pi * .9 * T)); poe(np.stack([gr, gr], 1), 0, .13)
poe(rele(), bar(10, 3) - .012, .40); poe(impacto(), bar(10, 3), .26)
r = le(sys.argv[2], 0, 5.75); i = np.arange(0, len(r) - 1, .85); r = np.stack([np.interp(i, np.arange(len(r)), r[:, k]) for k in (0, 1)], 1); O = np.zeros((int(9.5 * SR), 2)); c0 = .80; s0 = 1.36 - c0      # arranque curto: começa quando a lanterna acende
def trecho(a, b, em, g=1., e=.06, s=.16):
    """Trecho [a, b] do motor com o começo no instante em (contado da partida), com entrada e saída suaves."""
    x = r[int(a * SR):int(b * SR)].copy(); q = np.arange(len(x)) / SR; x *= (curva(q, 0, e) * (1 - curva(q, b - a - s, b - a)))[:, None]; j = int(em * SR); O[j:j + len(x)] += x * g
D2 = bar(11, 2) - L; D4 = bar(12) - L; trecho(c0, 1.36 + D2 - .10, 0, 1., .02); trecho(3.62, 5.02, s0 + D2 - .16, 1.05); trecho(5.02, 6.5, s0 + D4 - .16, 1.05, .05, .5); trecho(1.9, 3.25, s0 + D4 + .85, .8, .3, .5)     # partida, duas aceleradas nos cortes (a segunda já com a turbina), marcha lenta que some antes das mãos
O += .42 * fftconvolve(O, sala(1.7, 3000), axes=0)[:len(O)]; poe(O, L - s0, .96)
poe(rele(), L - .012, .36); poe(impacto(), L, .46); poe(impacto(), bar(11, 2), .18)
# mãos: entrada na virada da música, atrito do pano seguindo a velocidade medida quadro a quadro, e o encontro das palmas
MOV = dict(graxa=[2.2, 2.5, 2.4, 2.1, 1.9, 2.1, 2.2, 2.3, 2.3, 3.1, 1.7, 2.1, 2.0, 2.0, 1.6, 1.1, 1.5, 1.9, 1.9, 2.3, 2.1, 2.3, 2.0, 2.7, 3.5, 4.8, 5.9, 7.2, 8.3, 8.9, 9.2, 8.7, 8.0, 7.4, 6.7, 6.2, 6.3, 7.1, 6.2, 4.9, 2.6, 2.1],
    pano=[2.1, 1.5, 3.1, 5.0, 6.7, 8.1, 9.3, 10.4, 10.8, 10.9, 10.4, 9.0, 8.1, 7.2, 6.6, 5.5, 5.1, 3.7, 1.8, 1.6, 2.4, 3.7, 4.6, 5.6, 7.1, 8.6, 9.7, 10.7, 11.3, 11.4, 11.6, 10.2, 9.2, 7.8, 6.0, 3.8, 2.3, 1.2, 2.3, 4.4, 6.8])      # pixels por quadro das partes que mais se movem (fluxo óptico em um quarto do tamanho)
q24 = lambda t0: np.ceil(t0 * 24 - 1e-6) / 24
def atrito(nome, faixa, base, pot): v = np.array(MOV[nome]); n = int(len(v) / 24 * SR); s = np.arange(n) / SR; e = np.clip((np.interp(s, (np.arange(len(v)) + .5) / 24, v) - base) / (v.max() - base), 0, 1) ** pot; tr = filt(RNG.normal(size=n), 22, 'low'); tr = np.clip(1 + .30 * tr / tr.std(), .2, 2.); return filt(ruido(n), faixa, 'band') * (e * tr * np.minimum(1, s / .03) * np.minimum(1, (s[-1] - s) / .06))[:, None]
pn = atrito('pano', [700, 5200], 1.6, 1.3); lado = np.sin(np.linspace(0, 1, len(pn)) * 2 * np.pi) * .22; pn = pn * np.stack([1 + lado, 1 - lado], 1); poe(pn + .5 * atrito('pano', [180, 700], 1.6, 1.6)[:len(pn)], q24(bar(13, 3)), .150); poe(atrito('graxa', [500, 3600], 2.6, 1.4), q24(bar(13)), .170); poe(metal(310, .16), bar(13) + 1.62, .075)
def palmas():
    """Encontro das palmas: estalo macio e curto, corpo grave da mão e um resto de pele e tecido."""
    n = int(.6 * SR); s = np.arange(n) / SR; c = filt(ruido(n), [320, 2300], 'band') * (np.exp(-s / .013) + .35 * np.exp(-np.abs(s - .034) / .010))[:, None]; g = np.sin(2 * np.pi * np.cumsum(88 + 70 * np.exp(-s / .018)) / SR) * np.exp(-s / .075) * (1 - np.exp(-s / .0015)); a = filt(ruido(n), [1300, 4600], 'band') * ((s / .05) * np.exp(1 - s / .05))[:, None] ** 1.5 * .16; x = c * .85 + g[:, None] * .75 + a; return x + .30 * fftconvolve(x, sala(.9, 4000), axes=0)[:n]
poe(passa(.60, .22), bar(13) - 1.64, .17); poe(impacto(), bar(13), .42); poe(impacto(), bar(13, 3), .15); poe(passa(.34, .20), bar(14, 2) - 1.6, .09); poe(impacto(), bar(14, 2), .18)
poe(passa(.30, .10), bar(15) - 1.72, .085); poe(palmas(), bar(15) - .030, .52); poe(impacto(), bar(15), .40); poe(passa(.18, .24), bar(15, 1) - 1.6, .055); poe(impacto(), bar(15, 1), .16); poe(passa(.6, .2), bar(16) - 1.62, .15); poe(impacto(), bar(16), .46)
M = np.where(np.abs(M) > .8, np.sign(M) * (.8 + .2 * np.tanh((np.abs(M) - .8) / .2)), M); M *= (curva(T, 0, .02) * (1 - curva(T, FIM - .06, FIM)))[:, None]
def lufs(arq): r = subprocess.run(['ffmpeg', '-nostats', '-i', arq, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr; return [float(re.findall(p, r)[-1]) for p in (r'I:\s+(-?[\d.]+) LUFS', r'LRA:\s+([\d.]+) LU', r'Peak:\s+(-?[\d.]+) dBFS')]
def grava(x, arq, af=None): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-'] + (['-af', af] if af else []) + ['-c:a', 'pcm_s24le', arq], input=x.astype(np.float32).tobytes(), check=True)
sd = sys.argv[4]; grava(M * .7, sd); ga = .7 * 10 ** ((-13.8 - lufs(sd)[0]) / 20); grava(M, sd, f'volume={ga:.5f},aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample={SR}'); print('duração', round(FIM, 2), 'LUFS, LRA, pico:', lufs(sd), 'ganho', round(ga, 3))
for a, b, q in ((0, 9.2, 'abertura'), (TB, TC, 'traço'), (TC, TT, 'logotipo'), (TT, bar(3), 'closes Opala'), (bar(3), bar(6), 'drone fora'), (bar(6), bar(7), 'peças'), (bar(7), bar(10), 'interior'), (bar(10), bar(10, 3), 'perfil'), (bar(10, 3), L, 'lanterna e arranque'), (L, bar(12), 'faróis e capô'), (bar(12), bar(13), 'turbo e injeção'), (bar(13), bar(13, 3), 'graxa'), (bar(13, 3), bar(14, 2), 'pano'), (bar(14, 2), bar(15), 'mãos se aproximam'), (bar(15), bar(16), 'aperto'), (bar(16), FIM - 2.6, 'assinatura')): x = M[int(a * SR):int(b * SR)] * ga; print(f'{q:20s} {a:6.2f} rms {20 * np.log10(np.sqrt((x ** 2).mean())):6.1f} pico {20 * np.log10(np.abs(x).max()):5.1f}')
