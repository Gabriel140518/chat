/**
 * Aritmética monetária exata. Toda conta é feita com inteiros (BigInt nas
 * multiplicações) e arredondada uma única vez, em centavos, metade para cima.
 */

export const UMA_UNIDADE = 1000
export const CEM_POR_CENTO = 10_000

/** Teto aceito nos campos de valor: R$ 9.999.999,99. */
export const VALOR_MAXIMO = 999_999_999
/** Teto aceito nos campos de quantidade: 99.999,999. */
export const QUANTIDADE_MAXIMA = 99_999_999

const ESPACO_FIXO = '\u00A0'

/** Divisão inteira com arredondamento comercial: 0,5 sobe (em módulo). */
export function dividirArredondando(numerador: bigint, divisor: bigint): bigint {
  if (divisor <= 0n) throw new RangeError('Divisor precisa ser positivo')
  const negativo = numerador < 0n
  const n = negativo ? -numerador : numerador
  const q = (n * 2n + divisor) / (divisor * 2n)
  return negativo ? -q : q
}

function exigirInteiro(nome: string, valor: number) {
  if (!Number.isSafeInteger(valor)) throw new TypeError(`${nome} precisa ser inteiro: ${valor}`)
}

/** Quantidade (milésimos) × preço unitário (centavos) = centavos. */
export function multiplicar(quantidade: number, unitario: number): number {
  exigirInteiro('Quantidade', quantidade)
  exigirInteiro('Valor unitário', unitario)
  return Number(dividirArredondando(BigInt(quantidade) * BigInt(unitario), BigInt(UMA_UNIDADE)))
}

/** Percentual (centésimos de ponto) sobre uma base em centavos. */
export function aplicarPercentual(base: number, percentual: number): number {
  exigirInteiro('Base', base)
  exigirInteiro('Percentual', percentual)
  return Number(dividirArredondando(BigInt(base) * BigInt(percentual), BigInt(CEM_POR_CENTO)))
}

/** Quanto `parte` representa de `todo`, em centésimos de ponto. Nulo quando não há base. */
export function proporcao(parte: number, todo: number): number | null {
  if (todo === 0) return null
  const sinal = todo < 0 ? -1n : 1n
  return Number(
    dividirArredondando(BigInt(parte) * BigInt(CEM_POR_CENTO) * sinal, BigInt(Math.abs(todo))),
  )
}

export function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(Math.max(valor, minimo), maximo)
}

function separarMilhares(inteiro: string): string {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** 123456 vira "1.234,56". */
export function formatarValor(centavos: number): string {
  const sinal = centavos < 0 ? '-' : ''
  const abs = Math.abs(Math.trunc(centavos))
  const inteiro = Math.trunc(abs / 100).toString()
  const fracao = (abs % 100).toString().padStart(2, '0')
  return `${sinal}${separarMilhares(inteiro)},${fracao}`
}

/** 123456 vira "R$ 1.234,56", com espaço que não quebra de linha. */
export function formatarMoeda(centavos: number): string {
  return centavos < 0
    ? `-R$${ESPACO_FIXO}${formatarValor(-centavos)}`
    : `R$${ESPACO_FIXO}${formatarValor(centavos)}`
}

/** Forma curta para indicadores: "R$ 12,4 mil", "R$ 1,2 mi". */
export function formatarMoedaCurta(centavos: number): string {
  const reais = Math.abs(centavos) / 100
  const sinal = centavos < 0 ? '-' : ''
  const curto = (n: number, sufixo: string) =>
    `${sinal}R$${ESPACO_FIXO}${n.toFixed(1).replace('.', ',').replace(',0', '')}${ESPACO_FIXO}${sufixo}`
  if (reais >= 1_000_000) return curto(reais / 1_000_000, 'mi')
  if (reais >= 10_000) return curto(reais / 1_000, 'mil')
  return formatarMoeda(centavos)
}

function formatarDecimais(valor: number, casas: number): string {
  const sinal = valor < 0 ? '-' : ''
  const abs = Math.abs(valor)
  const base = 10 ** casas
  const inteiro = separarMilhares(Math.trunc(abs / base).toString())
  const fracao = (abs % base).toString().padStart(casas, '0').replace(/0+$/, '')
  return `${sinal}${inteiro}${fracao ? `,${fracao}` : ''}`
}

/** 1500 vira "1,5"; 1000 vira "1". */
export function formatarQuantidade(milesimos: number): string {
  return formatarDecimais(milesimos, 3)
}

/** 750 vira "7,5%". */
export function formatarPercentual(centesimos: number, casas = 2): string {
  if (casas < 2) {
    const passo = 10 ** (2 - casas)
    centesimos = Math.round(centesimos / passo) * passo
  }
  return `${formatarDecimais(centesimos, 2)}%`
}

/**
 * Lê um número digitado em português ou com ponto decimal e devolve o inteiro na
 * escala pedida. "1.234,5" com 2 casas = 123450. Devolve nulo se não for número.
 */
export function lerDecimal(texto: string, casas: number): number | null {
  let t = texto.replace(/R\$|%|\s|\u00A0/g, '')
  if (!t) return null
  const negativo = t.startsWith('-')
  if (negativo) t = t.slice(1)
  const virgula = t.lastIndexOf(',')
  if (virgula >= 0) {
    t = `${t.slice(0, virgula).replace(/[.,]/g, '')}.${t.slice(virgula + 1)}`
  } else if (/^\d{1,3}(\.\d{3})+$/.test(t) && casas !== 3) {
    // "1.234" sem vírgula: em valores, o ponto separa milhares.
    t = t.replace(/\./g, '')
  }
  if (!/^\d*\.?\d*$/.test(t) || !/\d/.test(t)) return null
  const [inteiro = '', fracao = ''] = t.split('.')
  const ajustada = `${fracao}${'0'.repeat(casas + 1)}`
  const bruto = BigInt(`${inteiro || '0'}${ajustada.slice(0, casas + 1)}`)
  const valor = Number(dividirArredondando(bruto, 10n))
  return Number.isSafeInteger(valor) ? (negativo ? -valor : valor) : null
}
