/**
 * Itens mais corriqueiros de uma oficina. Servem de sugestão enquanto não há histórico
 * de uso; depois disso, o que a oficina realmente usa passa na frente.
 */
import { identificar } from './modelo'

const PECAS = [
  'Óleo de motor 5W30 sintético', 'Filtro de óleo blindado', 'Filtro de ar do motor', 'Filtro de combustível para injeção', 'Filtro de cabine',
  'Filtro de combustível diesel', 'Pastilha de freio dianteira', 'Par de discos de freio dianteiros', 'Sapata de freio com lona', 'Fluido de freio DOT 4',
  'Kit de correia dentada com tensor', 'Correia de acessórios Poly V', 'Jogo de velas de ignição', 'Jogo de cabos de ignição', 'Bobina de ignição individual',
  'Par de amortecedores dianteiros', 'Kit do amortecedor dianteiro', 'Bieleta dianteira', 'Pivô inferior da suspensão', 'Terminal de direção direito',
  'Rolamento de roda dianteiro', 'Kit de embreagem com rolamento', 'Bomba d’água', 'Válvula termostática', 'Aditivo de radiador orgânico concentrado',
  'Bateria 12 V 60 Ah', 'Bico injetor multiponto', 'Bomba de combustível elétrica', 'Junta do cabeçote', 'Junta da tampa de válvulas',
  'Turbina completa (turbocompressor)', 'Bico injetor Common Rail solenoide', 'Abraçadeira rosca sem-fim 20-32 mm', 'Lâmpada H7 12 V 55 W', 'Lâmpada H4 12 V 60/55 W',
]

const SERVICOS = [
  'Diagnóstico eletrônico com scanner', 'Troca de óleo e filtro do motor', 'Troca de óleo e filtro do motor diesel', 'Revisão preventiva básica', 'Avaliação mecânica geral',
  'Substituição das pastilhas dianteiras', 'Substituição de discos e pastilhas', 'Substituição do kit de correia dentada', 'Substituição dos amortecedores dianteiros',
  'Substituição do kit de embreagem', 'Limpeza e teste de bicos injetores', 'Troca do líquido de arrefecimento', 'Substituição da bomba d’água', 'Substituição de velas e cabos de ignição',
  'Teste de bateria e alternador', 'Troca do fluido de freio', 'Substituição de buchas da suspensão', 'Substituição de terminal de direção', 'Reparo de chicote elétrico',
  'Diagnóstico do sistema common rail',
]

const mapa = new Map<string, number>()
PECAS.forEach((nome, i) => mapa.set(identificar('pc', nome), PECAS.length - i))
SERVICOS.forEach((nome, i) => mapa.set(identificar('sv', nome), SERVICOS.length - i))

/** Ordem de sugestão: quanto maior, mais comum. Zero para os demais. */
export const relevanciaInicial = (id: string): number => mapa.get(id) ?? 0
export const IDS_COMUNS: readonly string[] = [...mapa.keys()]
