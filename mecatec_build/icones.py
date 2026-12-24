"""Familia de icones de servico. Grade 48 x 48, traco 2, terminais retos, um unico acento dourado por icone."""
import math
S = 'fill="none" stroke="{c}" stroke-width="2" stroke-linejoin="miter" stroke-linecap="butt"'; G = 'fill="none" stroke="{g}" stroke-width="2" stroke-linejoin="miter" stroke-linecap="butt"'
P = lambda d, k=S: f'<path d="{d}" {k}/>'
CI = lambda x, y, r, k=S: f'<circle cx="{x}" cy="{y}" r="{r}" {k}/>'
def dente(cx, cy, r0, r1, n, rot=0):
    p = []
    for i in range(n):
        for a, r in ((-.30, r0), (-.17, r1), (.17, r1), (.30, r0)): t = (i + a * 1.0) * 2 * math.pi / n + rot; p.append(f'{cx + r * math.cos(t):.2f} {cy + r * math.sin(t):.2f}')
    return 'M' + 'L'.join(p) + 'Z'
ICONES = {
 'linha_leve': ('Linha leve', P('M4 32V25L11 22.5L17 14H31L39 22.5L44 25V32H39.5M30.5 32H17.5M8.5 32H4') + CI(13, 32, 4.5) + CI(35, 32, 4.5) + P('M14.5 22.5H35.5', G)),
 'diesel_leve': ('Diesel leve', P('M3 32V22H8L13 13.5H24V22H45V32H40.5M31.5 32H16.5M7.5 32H3') + CI(12, 32, 4.5) + CI(36, 32, 4.5) + P('M28 18H45', G)),
 'mecanica_geral': ('Mecânica geral', P('M42 12.5L35.5 19L29 12.5L35.5 6A10 10 0 0 0 23.5 19.5L6.5 36.5L11.5 41.5L28.5 24.5A10 10 0 0 0 42 12.5Z') + P('M14 34L26 22', G)),
 'diagnostico': ('Diagnóstico automotivo', P('M6 8H42V34H6ZM18 41H30M24 34V41') + P('M11 22H17L20 15L25 28L28.5 22H37', G)),
 'injecao_eletronica': ('Injeção eletrônica', P('M18 5H30V12H33V22H30L27.5 30H20.5L18 22H15V12H18ZM15 17H33M22 30V35M26 30V35') + P('M24 38V44M19 38L16 43.5M29 38L32 43.5', G)),
 'sistemas_eletricos': ('Sistemas elétricos', P('M5 15H43V39H5ZM10 15V10H17V15M31 15V10H38V15M11 27H17M31 27H37M34 24V30') + P('M25.5 19L21 27H26L22.5 35', G)),
 'preventiva': ('Manutenção preventiva', P('M24 4L41 10V23C41 33 34.5 40 24 44C13.5 40 7 33 7 23V10Z') + P('M16 23.5L22 29.5L33 18', G)),
 'corretiva': ('Manutenção corretiva', P(dente(24, 24, 13.5, 18, 8)) + CI(24, 24, 6) + P('M20 24H28M24 20V28', G)),
 'alimentacao': ('Sistemas de alimentação', P('M7 43V7H27V43M4 43H30M12 12H22V20H12ZM27 24H32V35.5A3.5 3.5 0 0 0 39 35.5V16L33 10') + P('M12 27H22', G)),
 'arrefecimento': ('Sistemas de arrefecimento', P('M6 11H42V37H6ZM12 11V6H19M36 37V42H29M13 11V37M20 11V37M28 11V37M35 11V37') + P('M6 24H42', G)),
 'suspensao_direcao': ('Suspensão e direção', P('M24 3V9M15 9H33M15 14L33 18.5M15 18.5L33 23M15 23L33 27.5M15 27.5L33 32M15 9V14M33 32V36M15 36H33M24 36V40') + CI(24, 42.5, 2.5, G)),
 'freios': ('Freios', CI(22, 24, 17) + CI(22, 24, 6) + P('M33 9.5L42 7V41L33 38.5') + ''.join(CI(22 + 11.5 * math.cos(a), 24 + 11.5 * math.sin(a), 1.1, G) for a in [math.pi * (.35 + .26 * i) for i in range(6)])),
 'transmissao': ('Transmissão', P(dente(17, 19, 9.5, 13, 8, .2)) + CI(17, 19, 3.5) + P(dente(34, 34, 6.2, 9, 7, .1)) + CI(34, 34, 2.2, G)),
 'turbo': ('Turbocompressor diesel', P('M26 8H43V16H33M26 8A17 17 0 1 0 38 25A12 12 0 0 0 33 16') + CI(22, 25, 6.5) + P('M22 18.5V31.5M15.5 25H28.5M17.4 20.4L26.6 29.6M26.6 20.4L17.4 29.6', G)),
}
def svg(n, c='#C7CBD0', g='#C6A66A', px=48):
    t, d = ICONES[n]; return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="{px}" height="{px}"><title>{t}</title>{d.replace("{c}", c).replace("{g}", g)}</svg>'
def g(n, x, y, tam, c='#C7CBD0', o='#C6A66A'):
    k = tam / 48; return f'<g transform="translate({x} {y}) scale({k})">{ICONES[n][1].replace("{c}", c).replace("{g}", o)}</g>'
