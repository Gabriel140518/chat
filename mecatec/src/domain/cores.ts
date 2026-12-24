/** Contas de cor usadas pela interface e pelo documento. */
type Rgb = [number, number, number]

export const corValida = (hex: string) => /^#[0-9a-f]{6}$/i.test(hex)

const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb
const hex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`

/** Mistura `parte` (0 a 1) de `b` em `a`. */
export function misturar(a: string, b: string, parte: number): string {
  const [x, y] = [rgb(a), rgb(b)]
  return hex(x.map((v, i) => v + (y[i]! - v) * parte) as Rgb)
}

export function comOpacidade(cor: string, alfa: number): string {
  return `rgba(${rgb(cor).join(',')},${alfa})`
}

function luminancia(cor: string): number {
  const [r, g, b] = rgb(cor).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Razão de contraste WCAG, de 1 a 21. */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m) as [number, number]
  return (x + 0.05) / (y + 0.05)
}

/** Clareia ou escurece a cor até ficar legível sobre o fundo. */
export function legivelSobre(cor: string, fundo: string, minimo = 4.5): string {
  const alvo = luminancia(fundo) > 0.4 ? '#000000' : '#FFFFFF'
  for (let p = 0; p <= 1; p += 0.04) {
    const c = misturar(cor, alvo, p)
    if (contraste(c, fundo) >= minimo) return c
  }
  return alvo
}
