/** Regras do orçamento: situação, versões e montagem do documento do cliente. */
import { calcular, calcularInterno, NOME_DA_BASE, rotuloDoDesconto } from './calculo'
import { formatarPercentual } from './dinheiro'
import type {
  Cliente,
  Configuracoes,
  DadosCliente,
  DadosVeiculo,
  DescontoGeral,
  DocumentoOrcamento,
  Instante,
  ItemOrcamento,
  LinhaDocumento,
  Orcamento,
  StatusOrcamento,
  Veiculo,
  VersaoOrcamento,
} from './tipos'
import { hoje, somarDias } from './validacao'

export const STATUS: Record<StatusOrcamento, { nome: string; tom: 'neutro' | 'info' | 'alerta' | 'ok' | 'erro' }> = {
  elaboracao: { nome: 'Em elaboração', tom: 'neutro' },
  enviado: { nome: 'Enviado', tom: 'info' },
  aguardando: { nome: 'Aguardando aprovação', tom: 'alerta' },
  aprovado: { nome: 'Aprovado', tom: 'ok' },
  recusado: { nome: 'Recusado', tom: 'erro' },
  concluido: { nome: 'Concluído', tom: 'ok' },
  cancelado: { nome: 'Cancelado', tom: 'erro' },
}

export const ORDEM_STATUS = Object.keys(STATUS) as StatusOrcamento[]

/** Situações em que alterar o conteúdo exige confirmação: já houve decisão do cliente. */
export const STATUS_DECIDIDO: ReadonlySet<StatusOrcamento> = new Set(['aprovado', 'recusado', 'concluido', 'cancelado'])

export const novoId = (): string => crypto.randomUUID()

export function formatarNumero(numero: number, demonstracao = false): string {
  if (demonstracao) return 'DEMO'
  return numero > 0 ? String(numero).padStart(5, '0') : 'novo'
}

export function dadosDoCliente(c: Cliente): DadosCliente {
  const { nome, documento, telefone, whatsapp, email, endereco } = c
  return { nome, documento, telefone, whatsapp, email, endereco }
}

export function dadosDoVeiculo(v: Veiculo): DadosVeiculo {
  const { marca, modelo, versao, anoFabricacao, anoModelo, motorizacao, cilindrada, combustivel, transmissao, quilometragem, placa } = v
  return { marca, modelo, versao, anoFabricacao, anoModelo, motorizacao, cilindrada, combustivel, transmissao, quilometragem, placa }
}

export const nomeDoVeiculo = (v: Pick<DadosVeiculo, 'marca' | 'modelo' | 'versao'>): string =>
  [v.marca, v.modelo, v.versao].filter(Boolean).join(' ')

export const anoDoVeiculo = (v: Pick<DadosVeiculo, 'anoFabricacao' | 'anoModelo'>): string =>
  v.anoFabricacao && v.anoModelo && v.anoFabricacao !== v.anoModelo
    ? `${v.anoFabricacao}/${v.anoModelo}`
    : v.anoModelo || v.anoFabricacao

export const motorDoVeiculo = (v: Pick<DadosVeiculo, 'motorizacao' | 'cilindrada' | 'combustivel'>): string => {
  const motor = v.motorizacao || v.cilindrada
  const repetido = motor.toLowerCase().includes(v.combustivel.toLowerCase())
  return [motor, !repetido && v.combustivel].filter(Boolean).join(' ')
}

export function orcamentoVazio(config: Configuracoes, agora = new Date()): Orcamento {
  const instante = agora.toISOString()
  return {
    id: novoId(),
    numero: 0,
    status: 'elaboracao',
    criadoEm: instante,
    atualizadoEm: instante,
    data: hoje(agora),
    clienteId: '',
    veiculoId: '',
    cliente: null,
    veiculo: null,
    itens: [],
    desconto: null,
    condicoes: {
      validadeDias: config.orcamento.validadeDias,
      prazo: '',
      pagamento: config.orcamento.pagamento,
      garantia: config.orcamento.garantia,
      observacoes: '',
    },
    total: 0,
    versoes: [],
    historico: [{ status: 'elaboracao', em: instante }],
    etapa: 0,
  }
}

export function duplicar(original: Orcamento, config: Configuracoes, agora = new Date()): Orcamento {
  const novo = orcamentoVazio(config, agora)
  return {
    ...novo,
    clienteId: original.clienteId,
    veiculoId: original.veiculoId,
    cliente: original.cliente,
    veiculo: original.veiculo,
    itens: original.itens.map((i) => ({ ...i, id: novoId() })),
    desconto: original.desconto,
    condicoes: { ...original.condicoes },
    total: original.total,
    duplicadoDe: original.numero,
    demonstracao: original.demonstracao,
  }
}

export function descreverDescontoGeral(desconto: DescontoGeral | null): string {
  if (!desconto || desconto.quantia <= 0) return ''
  const sobre = desconto.base === 'tudo' ? '' : ` em ${NOME_DA_BASE[desconto.base].toLowerCase()}`
  return desconto.tipo === 'percentual' ? `${formatarPercentual(desconto.quantia)}${sobre}` : sobre.trim()
}

/**
 * Monta o que o cliente vai ver. Os campos são copiados um a um: custo, margem e
 * resultado não têm lugar neste tipo, então não há como vazarem para a imagem.
 */
export function montarDocumento(
  orcamento: Orcamento,
  config: Configuracoes,
  versao: number,
  emissao = hoje(),
): DocumentoOrcamento {
  const calculo = calcular(orcamento.itens, orcamento.desconto)
  const linha = (item: ItemOrcamento): LinhaDocumento => {
    const c = calculo.linhas[item.id]!
    return {
      descricao: item.descricao,
      codigo: config.orcamento.mostrarCodigo ? item.codigo : '',
      marca: item.marca,
      unidade: item.unidade,
      quantidade: item.quantidade,
      unitario: item.unitario,
      bruto: c.bruto,
      desconto: c.desconto,
      descontoRotulo: rotuloDoDesconto(item.desconto),
      total: c.total,
    }
  }
  return {
    numero: orcamento.numero,
    versao,
    emissao,
    validade: somarDias(emissao, orcamento.condicoes.validadeDias),
    empresa: structuredClone(config.empresa),
    cliente: { ...(orcamento.cliente ?? { nome: '', documento: '', telefone: '', whatsapp: '', email: '', endereco: '' }) },
    veiculo: orcamento.veiculo && { ...orcamento.veiculo },
    pecas: orcamento.itens.filter((i) => i.tipo === 'peca').map(linha),
    servicos: orcamento.itens.filter((i) => i.tipo === 'servico').map(linha),
    totais: {
      pecas: calculo.pecas,
      servicos: calculo.servicos,
      subtotal: calculo.subtotal,
      descontoItens: calculo.descontoItens,
      descontoGeral: calculo.descontoGeral,
      descontoGeralRotulo: descreverDescontoGeral(orcamento.desconto),
      descontoTotal: calculo.descontoTotal,
      total: calculo.total,
    },
    condicoes: { ...orcamento.condicoes },
    mensagem: config.orcamento.mensagem,
    frase: config.orcamento.frase,
    demonstracao: Boolean(orcamento.demonstracao),
  }
}

/** Compara conteúdos ignorando versão e datas, que mudam a cada emissão. */
export function assinar(documento: DocumentoOrcamento): string {
  const { versao: _v, emissao: _e, validade: _d, ...conteudo } = documento
  const texto = JSON.stringify(conteudo)
  let a = 0x811c9dc5
  let b = 0x1000193
  for (let i = 0; i < texto.length; i++) {
    a = Math.imul(a ^ texto.charCodeAt(i), 0x01000193)
    b = Math.imul(b ^ texto.charCodeAt(i), 0x5bd1e995)
  }
  return `${(a >>> 0).toString(16)}${(b >>> 0).toString(16)}${texto.length.toString(16)}`
}

/** O que falta para emitir; lista vazia quando está tudo pronto. */
export function pendenciasParaEmitir(o: Orcamento): { etapa: number; texto: string }[] {
  const p: { etapa: number; texto: string }[] = []
  if (!o.cliente?.nome) p.push({ etapa: 0, texto: 'Escolha o cliente' })
  if (!o.veiculo) p.push({ etapa: 1, texto: 'Informe o veículo' })
  if (!o.itens.length) p.push({ etapa: 2, texto: 'Adicione ao menos uma peça ou serviço' })
  return p
}

/**
 * Emite a versão do orçamento.
 *  - conteúdo igual ao da última versão: reaproveita;
 *  - última versão nunca saiu do aplicativo: substitui, mantendo o número;
 *  - última versão já foi compartilhada ou salva: cria a próxima e preserva a anterior.
 */
export function emitirVersao(
  orcamento: Orcamento,
  config: Configuracoes,
  agora = new Date(),
): { orcamento: Orcamento; versao: VersaoOrcamento; nova: boolean } {
  const ultima = orcamento.versoes.at(-1)
  const emissao = hoje(agora)
  const provisorio = montarDocumento(orcamento, config, ultima?.versao ?? 1, emissao)
  const assinatura = assinar(provisorio)

  if (ultima && ultima.assinatura === assinatura && (ultima.exportadaEm || ultima.documento.emissao === emissao)) {
    return { orcamento, versao: ultima, nova: false }
  }

  const substituir = ultima && !ultima.exportadaEm
  const numero = !ultima ? 1 : substituir ? ultima.versao : ultima.versao + 1
  const instante = agora.toISOString()
  const versao: VersaoOrcamento = {
    versao: numero,
    emitidaEm: instante,
    assinatura,
    documento: { ...provisorio, versao: numero },
    custo: calcularInterno(orcamento.itens, provisorio.totais).custoTotal,
  }
  return {
    orcamento: {
      ...orcamento,
      data: emissao,
      total: provisorio.totais.total,
      atualizadoEm: instante,
      versoes: substituir ? [...orcamento.versoes.slice(0, -1), versao] : [...orcamento.versoes, versao],
    },
    versao,
    nova: !substituir,
  }
}

/** Marca que a versão saiu do aplicativo e, portanto, não pode mais ser sobrescrita. */
export function marcarExportada(o: Orcamento, versao: number, agora: Instante = new Date().toISOString()): Orcamento {
  return {
    ...o,
    versoes: o.versoes.map((v) => (v.versao === versao && !v.exportadaEm ? { ...v, exportadaEm: agora } : v)),
  }
}

export function mudarStatus(o: Orcamento, status: StatusOrcamento, nota?: string, agora: Instante = new Date().toISOString()): Orcamento {
  if (o.status === status) return o
  return { ...o, status, atualizadoEm: agora, historico: [...o.historico, { status, em: agora, ...(nota ? { nota } : {}) }] }
}

/** Alterar um orçamento já enviado ou decidido o devolve para elaboração, sem apagar nada. */
export function reabrirParaEdicao(o: Orcamento, agora?: Instante): Orcamento {
  if (o.status === 'elaboracao') return o
  const ultima = o.versoes.at(-1)
  return mudarStatus(o, 'elaboracao', ultima ? `Editado após a versão ${ultima.versao}` : 'Editado', agora)
}

export interface Indicadores {
  realizados: number
  aprovados: number
  pendentes: number
  elaboracao: number
  valorOrcado: number
  valorAprovado: number
}

const APROVADOS: ReadonlySet<StatusOrcamento> = new Set(['aprovado', 'concluido'])
const PENDENTES: ReadonlySet<StatusOrcamento> = new Set(['enviado', 'aguardando'])

/** Já foi apresentado ao cliente (ou finalizado) e não foi cancelado. */
export const foiRealizado = (o: Orcamento) =>
  o.status !== 'cancelado' && (o.status !== 'elaboracao' || o.versoes.length > 0)

/** Indicadores do mês (AAAA-MM), pela data de emissão. Demonstrações não entram. */
export function calcularIndicadores(orcamentos: readonly Orcamento[], mes: string): Indicadores {
  const r: Indicadores = { realizados: 0, aprovados: 0, pendentes: 0, elaboracao: 0, valorOrcado: 0, valorAprovado: 0 }
  for (const o of orcamentos) {
    if (o.demonstracao || !o.data.startsWith(mes)) continue
    if (o.status === 'elaboracao') r.elaboracao++
    if (!foiRealizado(o)) continue
    r.realizados++
    r.valorOrcado += o.total
    if (APROVADOS.has(o.status)) {
      r.aprovados++
      r.valorAprovado += o.total
    } else if (PENDENTES.has(o.status)) r.pendentes++
  }
  return r
}
