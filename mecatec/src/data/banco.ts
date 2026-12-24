/** Banco local do aplicativo (IndexedDB). Nenhum dado sai do aparelho por aqui. */
import Dexie, { type EntityTable } from 'dexie'
import type { Categoria, Cliente, Configuracoes, Fornecedor, ID, Orcamento, Peca, Servico, Veiculo } from '@/domain/tipos'

/** As fotos ficam fora do cadastro da peça para a busca continuar leve. */
export interface Foto {
  id: ID
  imagem: string
}

export interface Meta {
  chave: string
  valor: unknown
}

export class Banco extends Dexie {
  clientes!: EntityTable<Cliente, 'id'>
  veiculos!: EntityTable<Veiculo, 'id'>
  pecas!: EntityTable<Peca, 'id'>
  servicos!: EntityTable<Servico, 'id'>
  categorias!: EntityTable<Categoria, 'id'>
  fornecedores!: EntityTable<Fornecedor, 'id'>
  orcamentos!: EntityTable<Orcamento, 'id'>
  configuracoes!: EntityTable<Configuracoes, 'id'>
  fotos!: EntityTable<Foto, 'id'>
  meta!: EntityTable<Meta, 'chave'>

  constructor(nome = 'mecatec') {
    super(nome)
    this.version(1).stores({
      clientes: 'id, nome, atualizadoEm',
      veiculos: 'id, clienteId, placa',
      pecas: 'id, categoriaId, codigoInterno, fornecedorId',
      servicos: 'id, categoriaId',
      categorias: 'id, tipo',
      fornecedores: 'id, nome',
      orcamentos: 'id, numero, status, data, clienteId, veiculoId, atualizadoEm',
      configuracoes: 'id',
      fotos: 'id',
      meta: 'chave',
    })
  }
}

export const banco = new Banco()

export async function lerMeta<T>(chave: string, padrao: T): Promise<T> {
  return ((await banco.meta.get(chave))?.valor as T | undefined) ?? padrao
}

export const gravarMeta = (chave: string, valor: unknown) => banco.meta.put({ chave, valor })
