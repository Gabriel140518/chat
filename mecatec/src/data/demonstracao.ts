/**
 * Orçamento de demonstração. Cliente, veículo e valores são fictícios e ficam só dentro
 * deste orçamento: não entram no cadastro de clientes, na numeração nem nos indicadores.
 */
import { novoId, orcamentoVazio } from '@/domain/orcamento'
import { calcular } from '@/domain/calculo'
import type { Configuracoes, ItemOrcamento, Orcamento, TipoCatalogo } from '@/domain/tipos'

const item = (tipo: TipoCatalogo, descricao: string, quantidade: number, unitario: number, extra: Partial<ItemOrcamento> = {}): ItemOrcamento => ({
  id: novoId(), tipo, catalogoId: '', descricao, codigo: '', marca: '', unidade: tipo === 'peca' ? 'un' : 'sv',
  quantidade: quantidade * 1000, unitario, desconto: null, custo: null, ...extra,
})

export function orcamentoDeDemonstracao(config: Configuracoes, agora = new Date()): Orcamento {
  const base = orcamentoVazio(config, agora)
  const itens: ItemOrcamento[] = [
    item('peca', 'Kit de correia dentada com tensor', 1, 38900, { codigo: 'DEMO-01', unidade: 'kit', custo: 25900 }),
    item('peca', 'Bomba d’água', 1, 21500, { codigo: 'DEMO-02', custo: 13800 }),
    item('peca', 'Óleo de motor 5W30 sintético', 4, 5290, { codigo: 'DEMO-03', unidade: 'L', custo: 3350 }),
    item('peca', 'Filtro de óleo blindado', 1, 4200, { codigo: 'DEMO-04', custo: 2150 }),
    item('peca', 'Aditivo de radiador orgânico concentrado', 2, 3890, { codigo: 'DEMO-05', unidade: 'L', custo: 2200, desconto: { tipo: 'percentual', quantia: 1000 } }),
    item('servico', 'Substituição do kit de correia dentada', 1, 45000),
    item('servico', 'Substituição da bomba d’água', 1, 18000),
    item('servico', 'Troca de óleo e filtro do motor', 1, 6000),
  ]
  const desconto = { tipo: 'percentual', quantia: 500, base: 'servicos' } as const
  return {
    ...base,
    demonstracao: true,
    cliente: { nome: 'Cliente Demonstração', documento: '', telefone: '(00) 00000-0000', whatsapp: '', email: '', endereco: '' },
    veiculo: {
      marca: 'Marca', modelo: 'Modelo Demonstração', versao: '', anoFabricacao: '2019', anoModelo: '2020', motorizacao: '1.6 16V', cilindrada: '',
      combustivel: 'Flex', transmissao: 'Manual', quilometragem: 78500, placa: 'DEM0A00',
    },
    itens,
    desconto,
    condicoes: { ...base.condicoes, prazo: '2 dias úteis', observacoes: 'Orçamento de demonstração: cliente, veículo e valores são fictícios.' },
    total: calcular(itens, desconto).total,
    etapa: 5,
  }
}
