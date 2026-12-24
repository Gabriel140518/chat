"""Abertura e assinatura do tutorial, com as mesmas peças do vídeo da marca (video/filme.py, versão vertical): arrancada do motor, logotipo e título; no fim, assinatura e créditos.
uso: abertura.py <pasta de trabalho do vídeo> <abre|fim> <a> <b> <saida.mkv>     |     abertura.py <pasta> folha <saida.jpg>"""
import sys, subprocess
from pathlib import Path
A = Path(__file__).resolve().parent; arg = sys.argv[1:]; sys.argv = ['filme', 'v', arg[0]]; sys.path.insert(0, str(A.parent / 'video'))
import filme as f, numpy as np, cv2
FPS = 30; INI = 5.6; N_ABRE = round((f.TT - INI) * FPS); N_FIM = round(4.75 * FPS); cx = f.W / 2; LV, SB, MN, IN = f.LV, f.SB, f.MN, f.IN
def abre(i):
    t = INI + i / FPS; F = f.cena(t) * np.float32(f.sua(f.lim(i, -1, 5)))
    if t >= f.TB:
        fim = 1 - f.sua(f.lim(t, f.TT - .24, f.TT - .03)); f.linha(F, t, (('Como usar o aplicativo', LV),), 60, cx, 1090, f.TC - .55, centro=True); f.linha(F, t, (('de orçamentos', SB),), 60, cx, 1166, f.TC - .43, centro=True); f.linha(F, t, (('NO IPHONE, EM 9 PASSOS', MN),), 29, cx, 1290, f.TC + .10, cor=f.OURO, track=.14, centro=True); F = F * np.float32(fim)
    return F
CRED = ('Telas reais do aplicativo, com dados de exemplo. Narração com voz sintética.', 'Trilha: The Complex, Kevin MacLeod, incompetech.com, CC BY 4.0.')
def fim(i):
    t = f.TL - .12 + i / FPS; z = f.TL - .12 + N_FIM / FPS; F = f.peca('fim').assina(t); f.linha(F, t, (('Precisão e excelência', LV),), 52, cx, 960, f.TL + .55, centro=True); f.linha(F, t, (('automotiva', SB),), 52, cx, 1026, f.TL + .66, centro=True)
    for k, c in enumerate(CRED): G = f.glifo(((c, IN),), 23); f.poe(F, G, f.PRATA, cx - G.shape[1] / 2, 1500 + k * 36, .70 * f.sua(f.lim(t, f.TL + .9, f.TL + 1.4)))
    return F * np.float32(1 - f.sua(f.lim(t, z - .60, z - .06)))
def oito(F, i): a, b = (i * 37) % 97, (i * 61) % 97; return (np.clip(F * 255 + f.RU[a:a + f.H, b:b + f.W] * 1.0, 0, 255) + .5).astype(np.uint8)
if __name__ == '__main__':
    if arg[1] == 'conta': print(N_ABRE, N_FIM)
    elif arg[1] == 'folha':
        L = [cv2.resize(oito(g(i), i), (324, 576), interpolation=cv2.INTER_AREA) for g, i in [(abre, 0), (abre, 3), (abre, 40), (abre, 80), (abre, 112), (abre, 150), (abre, 185), (abre, 215), (abre, N_ABRE - 8), (fim, 4), (fim, 25), (fim, 60), (fim, 100), (fim, N_FIM - 6)]]; cv2.imwrite(arg[2], np.vstack([np.hstack(L[:7]), np.hstack(L[7:])])[..., ::-1], [1, 88])
    else:
        g = dict(abre=abre, fim=fim)[arg[1]]; a, b = int(arg[2]), int(arg[3]); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '1080x1920', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '4', '-pix_fmt', 'yuv444p', arg[4]], stdin=subprocess.PIPE)
        for i in range(a, b): p.stdin.write(oito(g(i), i).tobytes())
        p.stdin.close(); assert p.wait() == 0
