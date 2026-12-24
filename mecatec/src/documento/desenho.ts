/** Primitivas de desenho em canvas. Só usa recursos presentes no Safari do iPhone. */
import { SIMBOLO } from '@/ui/marca'

export type Ctx = CanvasRenderingContext2D

export interface Letra {
  familia?: 'texto' | 'display' | 'mono'
  peso?: 300 | 400 | 500 | 600 | 700
  tamanho: number
  cor?: string
}

export const FAMILIAS = { texto: '"Mecatec Text"', display: '"Mecatec Display"', mono: '"Mecatec Mono"' }
/** Altura das maiúsculas em relação ao corpo; centraliza o texto na linha. */
const CAPITULAR = 0.73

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

/** Desloca um quarto da altura: a inclinação 1:4 da marca. */
const RECUO = 0.25

/** Faixa com a lateral inclinada da marca. `x` é o canto de cima; embaixo o corte recua um quarto da altura. */
export function faceta(ctx: Ctx, x: number, y: number, ate: number, altura: number, cor: string) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(ate, y)
  ctx.lineTo(ate, y + altura)
  ctx.lineTo(x - altura * RECUO, y + altura)
  ctx.closePath()
  ctx.fillStyle = cor
  ctx.fill()
}

/** Fio na mesma inclinação da faceta. */
export function fio(ctx: Ctx, x: number, y: number, altura: number, cor: string, espessura = 3) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + espessura, y)
  ctx.lineTo(x + espessura - altura * RECUO, y + altura)
  ctx.lineTo(x - altura * RECUO, y + altura)
  ctx.closePath()
  ctx.fillStyle = cor
  ctx.fill()
}

/** Lâmina do símbolo; com `lado` -1, a do lado direito, espelhada. */
export function lamina(ctx: Ctx, x: number, y: number, comprimento: number, cor: string, espessura = 6, lado: 1 | -1 = 1) {
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + lado * comprimento, y + comprimento * RECUO)
  ctx.lineTo(x + lado * (comprimento - espessura * RECUO), y + comprimento * RECUO + espessura)
  ctx.lineTo(x - lado * espessura * RECUO, y + espessura)
  ctx.closePath()
  ctx.fillStyle = cor
  ctx.fill()
}

/** Símbolo oficial em cores chapadas. */
export function simbolo(ctx: Ctx, x: number, y: number, largura: number, corpo: string, farois: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(largura / 240, largura / 240)
  ctx.fillStyle = corpo
  ctx.fill(new Path2D(SIMBOLO.corpo))
  ctx.fillStyle = farois
  ctx.fill(new Path2D(SIMBOLO.farois))
  ctx.restore()
}

export function risco(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, cor: string, espessura = 1.5) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.strokeStyle = cor
  ctx.lineWidth = espessura
  ctx.stroke()
}

/** Ícones de contato, em grade de 24 unidades. */
const ICONES = {
  telefone: 'M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z',
  email: 'M3 5h18v14H3zM3 6l9 7 9-7',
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
