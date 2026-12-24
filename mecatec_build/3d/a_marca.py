from cena import *
def fundo_infinito(m, y=6, z=8, larg=40, r=2):
    p = [(-20, 0)] + [(y - r + r * math.sin(t * math.pi / 20), r - r * math.cos(t * math.pi / 20)) for t in range(11)] + [(y, z)]
    v, f = [], []
    for a, b in p: v += [(-larg / 2, a, b), (larg / 2, a, b)]
    for i in range(len(p) - 1): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    return malha('fundo', v, f, m, True)
def simbolo_metal():
    limpar(); m = M()
    parede = ruido(mat('par', '#101114', .62), 3.2, .25, .05, 10, rough=(.45, .75)); ruido(parede, 160, .12, .004)
    plano('p', 14, 9, parede)
    p = marca3d('simbolo', 5.2, mprata(m['esc'], m['ouroesc']), .34, .022); p.location = (0, 0, .10)
    # luz de contorno atras
    area((-4.5, 3.6, 4), (0, 0, 0), 1.2, 5, 330); area((5, 1.2, 2.2), (0, 0, 0), .7, 4, 160, (1, .93, .82)); area((0, -5, 5), (0, 0, 0), 6, .6, 90); area((0, 4.5, 6), (0, 0, 0), 7, 1.4, 160)
    camera((1.9, -3.4, 8.4), (0, .02, .1), 58, 4, (0, 0, .4)); render('02_IDENTIDADE_VISUAL/ELEMENTOS_GRAFICOS/simbolo_metal_escovado.jpg', 2400, 1350)
if __name__ == '__main__': executar({'simbolo_metal': simbolo_metal})
