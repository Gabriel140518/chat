/**
 * Motor de cálculo do orçamento.
 *
 *   subtotal de peças   = soma de quantidade × preço unitário
 *   subtotal de serviços = soma dos serviços
 *   subtotal geral      = peças + serviços
 *   desconto            = descontos dos itens + desconto geral sobre a base escolhida
 *   total final         = subtotal geral - desconto
 *
 * O desconto geral incide sobre o que sobrou depois dos descontos por item, e nenhum
 * desconto passa do valor disponível na sua base.
 */
import {
  aplicarPercentual,
  CEM_POR_CENTO,
  dividirArredondando,
  formatarMoeda,
  formatarPercentual,
  limitar,
  multiplicar,
  proporcao,
} from './dinheiro'
import type { BaseDesconto, Desconto, DescontoGeral, ItemOrcamento, ModoMargem } from './tipos'

export interface LinhaCalculada {
  bruto: number
  desconto: number
  total: number
}

export interface Calculo {
  linhas: Record<string, LinhaCalculada>
  pecas: number
  servicos: number
  subtotal: number
  descontoItens: number
  /** Valor sobre o qual o desconto geral pode incidir. */
  baseDesconto: number
  descontoGeral: number
  descontoTotal: number
  total: number
}

export interface ResultadoInterno {
  custoPecas: number
  custoServicos: number
  custoTotal: number
  resultado: number
  /** Resultado sobre o total final, em centésimos de ponto. Nulo quando o total é zero. */
  margem: number | null
  /** Peças sem custo informado: a estimativa fica otimista enquanto houver alguma. */
  pecasSemCusto: number
}

/** Aplica um desconto sem deixar passar da base. */
export function valorDoDesconto(base: number, desconto: Desconto | null | undefined): number {
  if (!desconto || base <= 0 || desconto.quantia <= 0) return 0
  return desconto.tipo === 'percentual'
    ? aplicarPercentual(base, limitar(desconto.quantia, 0, CEM_POR_CENTO))
    : limitar(desconto.quantia, 0, base)
}

export function calcularLinha(
  item: Pick<ItemOrcamento, 'quantidade' | 'unitario' | 'desconto'>,
): LinhaCalculada {
  const bruto = multiplicar(item.quantidade, item.unitario)
  const desconto = valorDoDesconto(bruto, item.desconto)
  return { bruto, desconto, total: bruto - desconto }
}

export function calcular(itens: readonly ItemOrcamento[], geral: DescontoGeral | null): Calculo {
  const linhas: Record<string, LinhaCalculada> = {}
  const bruto = { peca: 0, servico: 0 }
  const liquido = { peca: 0, servico: 0 }
  let descontoItens = 0

  for (const item of itens) {
    const linha = calcularLinha(item)
    linhas[item.id] = linha
    bruto[item.tipo] += linha.bruto
    liquido[item.tipo] += linha.total
    descontoItens += linha.desconto
  }

  const base: Record<BaseDesconto, number> = {
    tudo: liquido.peca + liquido.servico,
    pecas: liquido.peca,
    servicos: liquido.servico,
  }
  const baseDesconto = base[geral?.base ?? 'tudo']
  const descontoGeral = valorDoDesconto(baseDesconto, geral)
  const subtotal = bruto.peca + bruto.servico
  const descontoTotal = descontoItens + descontoGeral

  return {
    linhas,
    pecas: bruto.peca,
    servicos: bruto.servico,
    subtotal,
    descontoItens,
    baseDesconto,
    descontoGeral,
    descontoTotal,
    total: subtotal - descontoTotal,
  }
}

/** Mensagem quando o desconto digitado passa do permitido; nulo quando está tudo certo. */
export function avisoDeDesconto(base: number, desconto: Desconto | null): string | null {
  if (!desconto) return null
  if (desconto.quantia < 0) return 'O desconto não pode ser negativo.'
  if (desconto.tipo === 'percentual' && desconto.quantia > CEM_POR_CENTO)
    return 'O desconto máximo é 100%.'
  if (desconto.tipo === 'valor' && desconto.quantia > base)
    return `O desconto máximo aqui é ${formatarMoeda(Math.max(base, 0))}.`
  return null
}

export function rotuloDoDesconto(desconto: Desconto | null): string {
  if (!desconto || desconto.quantia <= 0) return ''
  return desconto.tipo === 'percentual'
    ? formatarPercentual(limitar(desconto.quantia, 0, CEM_POR_CENTO))
    : ''
}

export const NOME_DA_BASE: Record<BaseDesconto, string> = {
  tudo: 'Total',
  pecas: 'Peças',
  servicos: 'Mão de obra',
}

/** Informação privada da oficina: custo, margem e resultado estimado. */
export function calcularInterno(
  itens: readonly ItemOrcamento[],
  calculo: Pick<Calculo, 'total'>,
): ResultadoInterno {
  let custoPecas = 0
  let custoServicos = 0
  let pecasSemCusto = 0
  for (const item of itens) {
    if (item.custo === null) {
      if (item.tipo === 'peca') pecasSemCusto++
      continue
    }
    const custo = multiplicar(item.quantidade, item.custo)
    if (item.tipo === 'peca') custoPecas += custo
    else custoServicos += custo
  }
  const custoTotal = custoPecas + custoServicos
  const resultado = calculo.total - custoTotal
  return {
    custoPecas,
    custoServicos,
    custoTotal,
    resultado,
    margem: proporcao(resultado, calculo.total),
    pecasSemCusto,
  }
}

/**
 * Preço sugerido a partir do custo.
 *  - markup: percentual somado ao custo (custo 100 + 40% = 140);
 *  - margem: percentual que sobra sobre a venda (custo 100, margem 40% = 166,67).
 */
export function precoSugerido(custo: number, percentual: number, modo: ModoMargem): number | null {
  if (custo < 0 || percentual < 0) return null
  if (modo === 'markup') return custo + aplicarPercentual(custo, percentual)
  if (percentual >= CEM_POR_CENTO) return null
  return Number(
    dividirArredondando(BigInt(custo) * BigInt(CEM_POR_CENTO), BigInt(CEM_POR_CENTO - percentual)),
  )
}

/** Percentual praticado entre custo e preço, no mesmo critério de `precoSugerido`. */
export function margemPraticada(custo: number, preco: number, modo: ModoMargem): number | null {
  return proporcao(preco - custo, modo === 'markup' ? custo : preco)
}

/** Mão de obra sugerida: tempo × hora técnica. */
export function maoDeObraSugerida(minutos: number, horaTecnica: number): number {
  return Number(dividirArredondando(BigInt(minutos) * BigInt(horaTecnica), 60n))
}
