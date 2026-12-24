"""Mixagem do vídeo: ronco simulado (ronco.py), trilha e efeitos sintetizados. uso: mixagem.py <ronco.wav> <trilha.mp3> <saida.wav>"""
import sys, re, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; B = 60 / 104; bar = lambda n: 9.40 + n * 4 * B; TB, TC, TO, TF, TS, TL, FIM = bar(0), bar(1), bar(6), bar(12), bar(14), bar(15), bar(17); N = int(FIM * SR); T = np.arange(N) / SR; RNG = np.random.default_rng(3)
def le(a, ini=0., dur=None): c = ['ffmpeg', '-v', 'error', '-ss', str(ini)] + (['-t', str(dur)] if dur else []) + ['-i', a, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def poe(x, t0, g=1.):
    i = int(round(t0 * SR)); n = min(len(x), N - i)
    if n > 0: M[i:i + n] += x[:n] * g
curva = lambda x, a, b: .5 - .5 * np.cos(np.pi * np.clip((x - a) / (b - a), 0, 1)); passa = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def sala(dur, corte=3500): n = int(dur * SR); t = np.arange(n) / SR; r = RNG.normal(size=(n, 2)) * np.exp(-t * 6.9 / dur)[:, None]; r = sosfilt(butter(2, corte, 'low', fs=SR, output='sos'), r, axis=0); return r / np.sqrt((r ** 2).sum(0))
def impacto(f=1.):
    t = np.arange(int(2.6 * SR)) / SR; fr = 36 + 90 * np.exp(-t / .055); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .62) * (1 - np.exp(-t / .002)); b = sosfilt(butter(2, 1800, 'low', fs=SR, output='sos'), RNG.normal(size=(len(t), 2)), axis=0) * np.exp(-t / .045)[:, None]; x = np.stack([s, s], 1) * .62 + b * .55; r = fftconvolve(x, sala(1.9, 900), axes=0)[:len(t)]; return (x + .55 * r) * f
def rele():
    t = np.arange(int(.30 * SR)) / SR; c = passa(RNG.normal(size=(len(t), 2)), 900, 5200) * (np.exp(-t / .006) + .5 * np.exp(-np.abs(t - .021) / .004))[:, None]; h = (np.sin(2 * np.pi * 120 * t) + .5 * np.sin(2 * np.pi * 240 * t)) * np.exp(-t / .09) * (1 - np.exp(-t / .01)); return c * .5 + h[:, None] * .22
M = np.zeros((N, 2)); ron = le(sys.argv[1]); poe(ron, 0, 1.)
# trilha: 76,175 s da música cai em TB; entra por baixo do carro que se afasta
mus = le(sys.argv[2], 76.175 - .35, FIM - TB + .35 + .1); tm = np.arange(len(mus)) / SR + TB - .35; g = .66 * curva(tm, TB - .35, TB + .35) * (1 - curva(tm, FIM - 2.6, FIM - .05)); g *= 1 - .62 * (curva(tm, TS - .12, TS + .10) - curva(tm, TL - .30, TL)); poe(mus * g[:, None], TB - .35)
# volta dos faróis: as duas aceleradas do mesmo motor
a, b = 2.98, 5.42; seg = ron[int(a * SR):int(b * SR)].copy(); ts = np.arange(len(seg)) / SR; seg *= (curva(ts, 0, .05) * (1 - curva(ts, 2.16, 2.44)))[:, None]; seg = np.vstack([seg, np.zeros((int(1.6 * SR), 2))]); poe(seg + .30 * fftconvolve(seg, sala(1.5), axes=0)[:len(seg)], TS + .02, .88)
poe(impacto(), TB, .20); poe(impacto(), TC, .46); poe(impacto(), TF, .34); poe(impacto(), TL, .44)
n = int(1.5 * SR); s = np.arange(n) / n; poe(passa(RNG.normal(size=(n, 2)), 700, 6000) * (s ** 3.2)[:, None], TC - 1.5, .075)
for k in range(3): poe(rele(), TO + k * B, .30)
poe(rele(), TF, .38)
M = np.where(np.abs(M) > .8, np.sign(M) * (.8 + .2 * np.tanh((np.abs(M) - .8) / .2)), M); M *= (curva(T, 0, .02) * (1 - curva(T, FIM - .06, FIM)))[:, None]
def lufs(arq): r = subprocess.run(['ffmpeg', '-nostats', '-i', arq, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr; return [float(re.findall(p, r)[-1]) for p in (r'I:\s+(-?[\d.]+) LUFS', r'LRA:\s+([\d.]+) LU', r'Peak:\s+(-?[\d.]+) dBFS')]
def grava(x, arq, af=None): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-'] + (['-af', af] if af else []) + ['-c:a', 'pcm_s24le', arq], input=x.astype(np.float32).tobytes(), check=True)
sd = sys.argv[3]; grava(M * .7, sd); i0 = lufs(sd)[0]; ga = .7 * 10 ** ((-13.8 - i0) / 20); grava(M, sd, f'volume={ga:.5f},aresample=192000,alimiter=limit=0.84:attack=2:release=60:level=false,aresample={SR}'); print('LUFS, LRA, pico:', lufs(sd), 'ganho', round(ga, 3))
for q in ((0, 9.2), (9.4, 11.7), (11.7, 27.8), (30.2, 37), (37.1, 41.7), (41.7, 44), (44, 48.6)): x = M[int(q[0] * SR):int(q[1] * SR)] * ga; print(q, 'rms', round(20 * np.log10(np.sqrt((x ** 2).mean())), 1), 'pico', round(20 * np.log10(np.abs(x).max()), 1))
