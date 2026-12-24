"""Sequencias animadas para o video: varredura de luz no simbolo metalico e rotor do turbo em giro.
Uso: python 3d/h_video.py simbolo [ini fim]  |  python 3d/h_video.py turbo [ini fim]"""
from cena import *
from a_marca import *
V = Path('/tmp/claude-0/s/418496236375/scratchpad/video'); FPS = 24
suave = lambda t: t * t * (3 - 2 * t)
def quadros(nome, n, passo, w=1280, h=720, spp=24):
    """Renderiza quadros que ainda nao existem (retomavel)."""
    a, b = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (0, n); (V / nome).mkdir(parents=True, exist_ok=True); sc = bpy.context.scene; sc.cycles.seed = 7; sc.cycles.use_animated_seed = False; sc.render.use_persistent_data = True; sc.cycles.adaptive_threshold = .08
    for i in range(a, b):
        d = V / nome / f'{i:04d}.jpg'
        if d.exists(): continue
        passo(i / (n - 1)); bpy.context.view_layer.update(); render(d, w, h, spp, sc.view_settings.exposure)
def simbolo():
    limpar(); m = M(); parede = ruido(mat('par', '#0E0F12', .55), 3.2, .25, .05, 5, rough=(.40, .70)); plano('p', 16, 10, parede)
    p = marca3d('simbolo', 5.2, mprata(m['esc'], m['ouroesc']), .34, .022); p.location = (0, 0, .10)
    tira = area((-9, 1.5, 4.2), (0, 0, 0), 1.0, 6, 480); base = area((0, 5.2, 6), (0, 0, 0), 8, 1.2, 0); quente = area((5.2, 1.0, 2.2), (0, 0, 0), .7, 4, 0, (1, .93, .82)); rec = area((0, -5, 5), (0, 0, 0), 6, .6, 0)
    camera((1.9, -3.4, 8.4), (0, .02, .1), 58, 4.5, (0, 0, .4)); cam = bpy.context.scene.camera
    def passo(t):
        e = suave(min(1, t / .62)); x = -9.5 + 16.5 * e; tira.location = (x, 2.2, 4.0); d = Vector((x * .28, 0, 0)) - Vector(tira.location); tira.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); tira.data.energy = 520 * (1 - .75 * suave(max(0, (t - .55) / .45)))
        k = suave(max(0, min(1, (t - .38) / .45))); base.data.energy = 190 * k; quente.data.energy = 190 * k; rec.data.energy = 90 * k
        a = suave(t); L = Vector((3.4 - 1.9 * a, -4.6 + 1.5 * a, 7.4 + 1.1 * a)); alvo = Vector((.30 - .30 * a, .05, .12)); cam.location = L; z = (L - alvo).normalized(); ex = Vector((0, 1, 0)).cross(z).normalized(); ey = z.cross(ex); cam.rotation_euler = mathutils.Matrix((ex, ey, z)).transposed().to_euler(); cam.data.dof.focus_distance = (Vector((0, 0, .4)) - L).length
    quadros('simbolo', 41, passo)   # 1 a cada 3 quadros; o restante e interpolado por movimento no ffmpeg
def turbo():
    """Laco perfeito: 6 pas principais e 6 divisoras repetem a cada 60 graus, entao 10 quadros de 6 graus fecham o ciclo."""
    import g_fotos as G; G.render = lambda *a, **k: None; G.turbo(); sc = bpy.context.scene; sc.view_settings.exposure = .15
    gira = [o for o in D.objects if o.name.split('.')[0] in ('cubo', 'pa', 'porca', 'eixo')]; base = [o.rotation_euler[2] for o in gira]; print('rotor:', len(gira))
    def passo(t):
        for o, b in zip(gira, base): o.rotation_euler[2] = b - math.radians(60 * t * 9 / 10)
    quadros('turbo', 10, passo, spp=40)
if __name__ == '__main__': dict(simbolo=simbolo, turbo=turbo)[sys.argv[1]]()
