"""Som do tutorial do aplicativo: arrancada do motor e trilha no compasso (as mesmas do vídeo da marca), narração em primeiro plano, trilha que abaixa sob a voz e efeitos curtos sintetizados nos toques.
A gravação tem NT quadros a 30 por segundo; a assinatura cai no compasso 49, onde entra o final verdadeiro da música.
uso: som.py <pasta das falas> <eventos.json> <ronco_final.wav> <The_Complex.mp3> <saida.wav> [pasta para as pistas separadas]"""
import sys, re, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.ndimage import uniform_filter1d as media
VOZ, EVE, RONCO, MUS, SAIDA = sys.argv[1:6]; PISTAS = sys.argv[6] if len(sys.argv) > 6 else None
SR = 48000; B = 60 / 104; C = 4 * B; INI, N_ABRE, NT, N_FIM = 5.6, 252, 3251, 142; AB = N_ABRE / 30; FI = AB + NT / 30; FIM = FI + N_FIM / 30; TB = 9.40 - INI; bar = lambda n: TB + n * C; TL = FI + .12
N = int(FIM * SR); T = np.arange(N) / SR; RNG = np.random.default_rng(5); E = json.load(open(EVE)); F = json.load(open(VOZ + '/falas.json')); pista = {k: np.zeros((N, 2)) for k in ('ronco', 'trilha', 'voz', 'efeitos')}
def le(a, ini=0., dur=None): c = ['ffmpeg', '-v', 'error', '-ss', str(ini)] + (['-t', str(dur)] if dur else []) + ['-i', a, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def poe(p, x, t0, g=1.):
    M = pista[p]; i = int(round(t0 * SR)); j = max(0, -i); n = min(len(x) - j, N - i - j)
    if n > 0: M[i + j:i + j + n] += x[j:j + n] * g
curva = lambda x, a, b: .5 - .5 * np.cos(np.pi * np.clip((x - a) / (b - a), 0, 1)); filt = lambda x, f, tipo: sosfilt(butter(2, f, tipo, fs=SR, output='sos'), x, axis=0); reto = lambda x, f, tipo: sosfiltfilt(butter(2, f, tipo, fs=SR, output='sos'), x, axis=0); ruido = lambda n: RNG.normal(size=(n, 2)); dB = lambda x: 10 ** (x / 20)
def sala(dur, corte=3500): n = int(dur * SR); t = np.arange(n) / SR; r = filt(ruido(n) * np.exp(-t * 6.9 / dur)[:, None], corte, 'low'); return r / np.sqrt((r ** 2).sum(0))
def impacto(): t = np.arange(int(2.6 * SR)) / SR; fr = 36 + 90 * np.exp(-t / .055); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t / .62) * (1 - np.exp(-t / .002)); b = filt(ruido(len(t)), 1800, 'low') * np.exp(-t / .045)[:, None]; x = np.stack([s, s], 1) * .62 + b * .55; return x + .55 * fftconvolve(x, sala(1.9, 900), axes=0)[:len(t)]
def passa(sobe=.55, desce=.26, dur=2.4, pico=1.6): n = int(dur * SR); s = np.arange(n) / SR - pico; w = ruido(n); e = lambda a, b: np.exp(-(np.where(s < 0, s / a, s / b)) ** 2)[:, None]; return filt(w, [250, 1500], 'band') * e(sobe, desce) + .5 * filt(w, [1500, 5200], 'band') * e(sobe * .55, desce * .6)
SL = sala(.9, 6500)
def notas(fs, passo=.085, dec=.22, brilho=.22):
    """Aviso curto de notas em sequência (dó menor, o tom da trilha), com cauda de sala."""
    n = int((passo * len(fs) + 1.1) * SR); s = np.arange(n) / SR; x = np.zeros(n)
    for k, f in enumerate(fs): u = (s - k * passo).clip(0); x += (np.sin(2 * np.pi * f * u) + brilho * np.sin(2 * np.pi * 2 * f * u) + .07 * np.sin(2 * np.pi * 3.01 * f * u)) * np.exp(-u / dec) * (1 - np.exp(-u / .003)) * (s >= k * passo)
    x = np.stack([x, np.roll(x, 29)], 1); return x + .35 * fftconvolve(x, SL, axes=0)[:n]
def toque(f=300., d=.017): n = int(.12 * SR); s = np.arange(n) / SR; x = np.sin(2 * np.pi * np.cumsum(f * (1 + .55 * np.exp(-s / .008))) / SR) * np.exp(-s / d) * (1 - np.exp(-s / .0008)); return np.stack([x, x], 1) + .28 * filt(ruido(n), [1600, 5200], 'band') * np.exp(-s / .0035)[:, None]
def tecla(): n = int(.05 * SR); s = np.arange(n) / SR; k = RNG.uniform(.55, 1.); p = RNG.uniform(-.25, .25); return (filt(ruido(n), [1500, 5600], 'band') * np.exp(-s / .0032)[:, None] + (np.sin(2 * np.pi * 420 * RNG.uniform(.92, 1.08) * s) * np.exp(-s / .006))[:, None] * .35) * k * np.array([1 - p, 1 + p])
def sobe(): n = int(.42 * SR); s = np.arange(n) / SR; u = s / s[-1]; e = np.sin(np.pi * u ** .7) ** 2; x = np.sin(2 * np.pi * np.cumsum(420 + 760 * u ** 1.4) / SR) * e * .5; return np.stack([x, x], 1) + filt(ruido(n), [1200, 6000], 'band') * (e * u)[:, None] * .5
# motor e trilha
poe('ronco', le(RONCO, INI, 9.4 - INI + 3.), 0); q = np.arange(N) / SR; pista['ronco'] *= curva(q, 0, .10)[:, None]
def musica(n0, n1, em, antes=.03, depois=.03): a = 76.175 + n0 * C - antes; x = le(MUS, a, (n1 - n0) * C + antes + depois); s = np.arange(len(x)) / SR; x *= (np.sqrt(curva(s, 0, 2 * antes) if antes else 1) * (np.sqrt(1 - curva(s, s[-1] - 2 * depois, s[-1])) if depois else 1))[:, None]; poe('trilha', x, bar(em) - antes)
musica(0, 47, 0, .35); musica(75, 77, 47); musica(77, 80, 49, .03, 0)
# nível da trilha: corpo cheio na revelação do logotipo; depois, plano de fundo com graves aliviados e volume por compasso mais parelho
m = pista['trilha']; r = np.sqrt(media(reto(m.mean(1), 160, 'high') ** 2, int(C * SR)).clip(0) + 1e-9); alvo = dB(-15.5); par = np.clip((alvo / r) ** .55, .5, 2.6); tut = curva(T, bar(2) - .9, bar(2) + .3) * (1 - curva(T, bar(49) - .02, bar(49) + .02))
m -= .62 * tut[:, None] * reto(m, 130, 'low'); m *= (1 + tut * (par - 1))[:, None]
# voz: limpa os graves, abre um pouco a presença e nivela frase por frase
voz = np.zeros(N); fala = [(k, t) for k, t in [('abre', AB - F['abre']['dur'] - .12)] + [(f['k'], AB + f['t'] / 1000) for f in E['falas']] + [('fim', TL + .50)]]
for k, t in fala:
    x = le(f'{VOZ}/{k}_c.wav')[:, 0]; x = reto(x, 85, 'high'); x = x + .30 * reto(x, 4200, 'high') - .12 * reto(x, [220, 420], 'band'); e = np.sqrt(media(x ** 2, int(.012 * SR)).clip(0)) + 1e-6; at = e > .10 * e.max(); x *= dB(-19) / np.sqrt((x[at] ** 2).mean()); e *= dB(-19) / np.sqrt((x[at] ** 2).mean()); e = np.sqrt(media(x ** 2, int(.02 * SR)).clip(0)) + 1e-6; g = np.minimum(1, (dB(-19) / e) ** .42); g = fftconvolve(np.pad(g, 1200, 'edge'), np.hanning(2401) / np.hanning(2401).sum(), 'valid'); x = x * g; x *= dB(-19) / np.sqrt((x[at] ** 2).mean()); i = int(t * SR); voz[i:i + len(x)] += x[:N - i]
v2 = np.stack([voz, voz], 1); pista['voz'] = v2 + .050 * fftconvolve(v2, sala(.35, 5200), axes=0)[:N]
# a trilha e os efeitos abaixam enquanto há voz; a faixa da fala abre mais que o resto
at = np.zeros(N)
for k, t in fala: at[max(0, int((t - .16) * SR)):int((t + F[k]['dur'] + .10) * SR)] = 1
n = int(.16 * SR); at = fftconvolve(np.pad(at, n, 'edge'), np.hanning(2 * n + 1) / np.hanning(2 * n + 1).sum(), 'valid'); n = int(.55 * SR); lento = fftconvolve(np.pad(at, (n - 1, 0), 'constant'), np.exp(-np.arange(n) / (.22 * SR)) / np.exp(-np.arange(n) / (.22 * SR)).sum(), 'valid'); at = np.maximum(at, lento).clip(0, 1)
ganho = dB(-3.6) * (1 - tut) + tut * dB(-13.5); ganho *= dB(-6.5 * at * tut - 9.5 * at * (1 - tut)); m -= (.45 * at)[:, None] * reto(m, [900, 3800], 'band'); m *= ganho[:, None]; m *= (1 - curva(T, FIM - 1.2, FIM - .05))[:, None]
# efeitos
poe('efeitos', impacto(), bar(0), .22); poe('efeitos', impacto(), bar(1), .34); n = int(1.5 * SR); s = np.arange(n) / n; poe('efeitos', filt(ruido(n), [700, 6000], 'band') * (s ** 3.2)[:, None], bar(1) - 1.5, .06)
FX = dict(toque=(lambda: toque(), .115), tecla=(tecla, .040), menu=(lambda: toque(560, .011), .050), folha=(lambda: passa(.13, .16, .9, .35), .030), entra=(lambda: passa(.16, .20, 1., .4), .040), abre=(lambda: passa(.18, .30, 1.2, .4), .055), envia=(sobe, .075), realce=(lambda: notas([1567.98], .08, .30, .15), .016), plim=(lambda: notas([1046.5, 1567.98], .09), .034), chega=(lambda: notas([783.99, 1174.66], .11, .20), .048), ok=(lambda: notas([1046.5, 1567.98], .10, .26), .042))
PICO = dict(folha=.35, entra=.4, abre=.4)
for e in E['sons']:
    t = AB + e['t'] / 1000
    if e['t'] / 1000 > NT / 30 - .05: continue
    if e['s'] == 'passo': poe('efeitos', passa(.34, .24, 2.2, 1.4), t - 1.4, .060); poe('efeitos', impacto(), t, .105); continue
    f, g = FX[e['s']]; poe('efeitos', f(), t - PICO.get(e['s'], 0), g)
poe('efeitos', passa(.55, .22), TL - 1.62, .11); poe('efeitos', impacto(), TL, .50); pista['efeitos'] *= dB(-2.5 * at * tut)[:, None]
pista['ronco'] *= .92; M = sum(pista.values()); M = np.where(np.abs(M) > .8, np.sign(M) * (.8 + .2 * np.tanh((np.abs(M) - .8) / .2)), M); M *= (1 - curva(T, FIM - .05, FIM))[:, None]
def lufs(arq): r = subprocess.run(['ffmpeg', '-nostats', '-i', arq, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr; return [float(re.findall(p, r)[-1]) for p in (r'I:\s+(-?[\d.]+) LUFS', r'LRA:\s+([\d.]+) LU', r'Peak:\s+(-?[\d.]+) dBFS')]
def grava(x, arq, af=None): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-'] + (['-af', af] if af else []) + ['-c:a', 'pcm_s24le', arq], input=x.astype(np.float32).tobytes(), check=True)
grava(M * .6, SAIDA); ga = .6 * dB(-13.8 - lufs(SAIDA)[0])
for _ in range(2): grava(M, SAIDA, f'volume={ga:.5f},aresample=192000,alimiter=limit=0.72:attack=2:release=60:level=false,aresample={SR}'); L = lufs(SAIDA); ga *= dB(min(1.5, -14 - L[0])) if abs(L[0] + 14) > .15 else 1
print('duração', round(FIM, 3), 'quadros', N_ABRE + NT + N_FIM, 'assinatura', round(TL, 3), 'compasso 49 em', round(bar(49), 3), '| LUFS, LRA, pico:', L)
hp = {k: reto(v.mean(1), 200, 'high') for k, v in pista.items()}; R = lambda x, a, b: 20 * np.log10(np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) * ga + 1e-9)
print('fala       voz  trilha efeitos (acima de 200 Hz, dB)'); print('  '.join(f"{k}: {R(hp['voz'], t, t + F[k]['dur']):.0f}/{R(hp['trilha'], t, t + F[k]['dur']):.0f}/{R(hp['efeitos'], t, t + F[k]['dur']):.0f}" for k, t in fala)); print('ronco', round(R(hp['ronco'], 0, 3.5), 1), 'logotipo sem voz', round(R(hp['trilha'], 3.9, 4.5), 1))
if PISTAS: [grava(v * ga, f'{PISTAS}/pista_{k}.wav') for k, v in pista.items()]
