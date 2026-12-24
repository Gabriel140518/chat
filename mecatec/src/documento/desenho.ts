/** Primitivas de desenho em canvas. Só usa recursos presentes no Safari do iPhone. */
import { caminhoDeEngrenagem } from '@/ui/engrenagem'

export type Ctx = CanvasRenderingContext2D

export interface Letra {
  familia?: 'texto' | 'display'
  peso?: 400 | 500 | 600 | 700
  tamanho: number
  cor?: string
}

export const FAMILIAS = { texto: '"Mecatec Text"', display: '"Mecatec Display"' }
/** Altura das maiúsculas em relação ao corpo; centraliza o texto na linha. */
const CAPITULAR = 0.7

export const fonte = ({ familia = 'texto', peso = 400, tamanho }: Letra) => `${peso} ${tamanho}px ${FAMILIAS[familia]}, system-ui, sans-serif`

export function medir(ctx: Ctx, texto: string, letra: Letra): number {
  ctx.font = fonte(letra)
  return ctx.measureText(texto).width
}

interface Posicao {
  alinhar?: 'left' | 'center' | 'right'
  /** Reduz a letra até caber nesta largura; se nem assim couber, termina em reticências. */
  caber?: number
  /** Menor redução aceita, de 0 a 1. */
  minimo?: number
}

/** Escreve uma linha centralizada na altura informada e devolve a largura ocupada. */
export function escrever(ctx: Ctx, texto: string, x: number, topo: number, altura: number, letra: Letra, { alinhar = 'left', caber, minimo = 0.6 }: Posicao = {}): number {
  const l = caber ? ajustar(ctx, texto, letra, caber, minimo) : letra
  if (caber) texto = encurtar(ctx, texto, l, caber)
  ctx.font = fonte(l)
  ctx.fillStyle = l.cor ?? '#000'
  ctx.textAlign = alinhar
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(texto, x, topo + altura / 2 + (l.tamanho * CAPITULAR) / 2)
  return ctx.measureText(texto).width
}

export function encurtar(ctx: Ctx, texto: string, letra: Letra, largura: number): string {
  if (medir(ctx, texto, letra) <= largura + 0.5) return texto
  let n = texto.length - 1
  while (n > 1 && medir(ctx, `${texto.slice(0, n).trimEnd()}…`, letra) > largura) n--
  return `${texto.slice(0, n).trimEnd()}…`
}

function ajustar(ctx: Ctx, texto: string, letra: Letra, largura: number, minimo: number): Letra {
  const atual = medir(ctx, texto, letra)
  return atual <= largura ? letra : { ...letra, tamanho: Math.max(letra.tamanho * minimo, Math.floor((letra.tamanho * largura) / atual * 2) / 2) }
}

/** Rótulo em maiúsculas com espaço entre letras (o Safari não tem `letterSpacing` no canvas). */
export function escreverEspacado(ctx: Ctx, texto: string, x: number, topo: number, altura: number, letra: Letra, espaco: number, alinhar: 'left' | 'right' = 'left'): number {
  ctx.font = fonte(letra)
  ctx.fillStyle = letra.cor ?? '#000'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const larguras = [...texto].map((c) => ctx.measureText(c).width + espaco)
  const total = larguras.reduce((a, b) => a + b, -espaco)
  let cursor = alinhar === 'right' ? x - total : x
  const y = topo + altura / 2 + (letra.tamanho * CAPITULAR) / 2
  ;[...texto].forEach((c, i) => {
    ctx.fillText(c, cursor, y)
    cursor += larguras[i]!
  })
  return total
}

/** Quebra em linhas por palavra; palavra maior que a linha é partida. */
export function quebrar(ctx: Ctx, texto: string, letra: Letra, largura: number): string[] {
  ctx.font = fonte(letra)
  const cabe = (t: string) => ctx.measureText(t).width <= largura
  const linhas: string[] = []
  for (const paragrafo of texto.replace(/\r/g, '').split('\n')) {
    let linha = ''
    for (let palavra of paragrafo.split(/[ \t]+/).filter(Boolean)) {
      const tentativa = linha ? `${linha} ${palavra}` : palavra
      if (cabe(tentativa)) {
        linha = tentativa
        continue
      }
      if (linha) linhas.push(linha)
      while (!cabe(palavra)) {
        let n = palavra.length - 1
        while (n > 1 && !cabe(palavra.slice(0, n))) n--
        linhas.push(palavra.slice(0, n))
        palavra = palavra.slice(n)
      }
      linha = palavra
    }
    linhas.push(linha)
  }
  while (linhas.length && !linhas.at(-1)) linhas.pop()
  return linhas
}

/** Retângulo com cantos chanfrados. */
export function chanfrado(ctx: Ctx, x: number, y: number, l: number, a: number, c: number) {
  ctx.beginPath()
  ctx.moveTo(x + c, y)
  ctx.lineTo(x + l - c, y)
  ctx.lineTo(x + l, y + c)
  ctx.lineTo(x + l, y + a - c)
  ctx.lineTo(x + l - c, y + a)
  ctx.lineTo(x + c, y + a)
  ctx.lineTo(x, y + a - c)
  ctx.lineTo(x, y + c)
  ctx.closePath()
}

/** A placa do logotipo: hexágono alongado. */
export function placa(ctx: Ctx, x: number, y: number, l: number, a: number, ponta = a * 0.26, corte = a * 0.24) {
  ctx.beginPath()
  ctx.moveTo(x + ponta, y)
  ctx.lineTo(x + l - ponta, y)
  ctx.lineTo(x + l, y + corte + ponta * 0.4)
  ctx.lineTo(x + l, y + a - corte - ponta * 0.4)
  ctx.lineTo(x + l - ponta, y + a)
  ctx.lineTo(x + ponta, y + a)
  ctx.lineTo(x, y + a - corte - ponta * 0.4)
  ctx.lineTo(x, y + corte + ponta * 0.4)
  ctx.closePath()
}

export function vertical(ctx: Ctx, y: number, altura: number, cores: readonly string[]): CanvasGradient {
  const g = ctx.createLinearGradient(0, y, 0, y + altura)
  cores.forEach((c, i) => g.addColorStop(i / (cores.length - 1), c))
  return g
}

export function horizontal(ctx: Ctx, x: number, largura: number, cores: readonly string[]): CanvasGradient {
  const g = ctx.createLinearGradient(x, 0, x + largura, 0)
  cores.forEach((c, i) => g.addColorStop(i / (cores.length - 1), c))
  return g
}

export function risco(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, cor: string, espessura = 1.5) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.strokeStyle = cor
  ctx.lineWidth = espessura
  ctx.stroke()
}

/** Contorno de engrenagem, usado como textura do cabeçalho. */
export function engrenagem(ctx: Ctx, cx: number, cy: number, raio: number, dentes = 12) {
  const passo = (Math.PI * 2) / dentes
  const interno = raio * 0.84
  ctx.beginPath()
  for (let i = 0; i < dentes; i++) {
    const a = i * passo
    const p = (r: number, ang: number) => ctx.lineTo(cx + r * Math.cos(ang), cy + r * Math.sin(ang))
    p(interno, a - passo * 0.32)
    p(raio, a - passo * 0.17)
    p(raio, a + passo * 0.17)
    p(interno, a + passo * 0.32)
  }
  ctx.closePath()
  ctx.moveTo(cx + raio * 0.55, cy)
  ctx.arc(cx, cy, raio * 0.55, 0, Math.PI * 2)
}

/** Ícones lineares em grade de 24 unidades. */
const ICONES = {
  telefone: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z',
  email: 'M3 5h18v14H3zM3 6l9 7 9-7',
  cliente: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20.5c.6-4 3.8-6 8-6s7.400 2 8 6',
  veiculo: 'M3 16v-3.600l2-1.200 1.900-4A2 2 0 0 1 8.700 6h6.600a2 2 0 0 1 1.800 1.200l1.900 4 2 1.200V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM5 11.200h14M6.500 14h1.500M16 14h1.500M5.500 17v2M18.500 17v2',
  pecas: caminhoDeEngrenagem(),
  servicos: 'M14.7 6.3a4.500 4.500 0 0 1 5.900-1.500l-2.900 2.900.4 2.200 2.200.4 1-1a4.500 4.500 0 0 1-6.300 4.700L8.500 20.500a2.120 2.120 0 0 1-3-3L12 11a4.500 4.500 0 0 1 2.700-4.700z',
  resumo: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6',
  validade: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  prazo: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
  pagamento: 'M3 6h18v12H3zM3 10h18M7 14.500h4',
  garantia: 'M12 3l8 3v6c0 4.500-3.200 7.700-8 9-4.800-1.300-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-4.500',
  observacoes: 'M5 3h10l4 4v14H5zM15 3v4h4M8.500 12h7M8.500 16h5',
} as const
export type Icone = keyof typeof ICONES

export function icone(ctx: Ctx, nome: Icone, x: number, y: number, lado: number, cor: string, espessura = 2) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(lado / 24, lado / 24)
  ctx.strokeStyle = cor
  ctx.lineWidth = espessura
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(ICONES[nome]))
  ctx.restore()
}
