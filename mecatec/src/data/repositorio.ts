/** Operações de gravação. Toda regra que envolve mais de uma tabela roda em transação. */
import { montarCodigo } from '@/catalogo/modelo'
import type { Categoria, Cliente, Configuracoes, Fornecedor, ID, Orcamento, Peca, Servico, Veiculo } from '@/domain/tipos'
import { banco } from './banco'
import { proximaSequencia } from './semear'

const agora = () => new Date().toISOString()

/** Desfaz uma exclusão. Devolvida por todas as funções `excluir`. */
export type Desfazer = () => Promise<void>

// Orçamentos

/** Grava o orçamento; na primeira vez, reserva o número sequencial na mesma transação. */
export async function salvarOrcamento(orcamento: Orcamento): Promise<Orcamento> {
  return banco.transaction('rw', banco.orcamentos, banco.configuracoes, async () => {
    let salvo = orcamento
    if (!orcamento.numero && !orcamento.demonstracao) {
      const existente = await banco.orcamentos.get(orcamento.id)
      if (existente?.numero) salvo = { ...orcamento, numero: existente.numero }
      else {
        const config = (await banco.configuracoes.get('app'))!
        let numero = Math.max(1, config.orcamento.proximoNumero)
        while (await banco.orcamentos.where('numero').equals(numero).count()) numero++
        salvo = { ...orcamento, numero }
        await banco.configuracoes.put({ ...config, orcamento: { ...config.orcamento, proximoNumero: numero + 1 } })
      }
    }
    await banco.orcamentos.put(salvo)
    return salvo
  })
}

export async function excluirOrcamento(id: ID): Promise<Desfazer> {
  return banco.transaction('rw', banco.orcamentos, banco.configuracoes, async () => {
    const o = await banco.orcamentos.get(id)
    if (!o) return async () => {}
    const config = (await banco.configuracoes.get('app'))!
    await banco.orcamentos.delete(id)
    // Rascunho que nunca saiu do aplicativo devolve o número, para não deixar falha na sequência.
    const devolve = o.numero > 0 && o.numero === config.orcamento.proximoNumero - 1 && !o.versoes.some((v) => v.exportadaEm)
    if (devolve) await banco.configuracoes.put({ ...config, orcamento: { ...config.orcamento, proximoNumero: o.numero } })
    return async () => {
      const ocupado = o.numero > 0 && (await banco.orcamentos.where('numero').equals(o.numero).count()) > 0
      await salvarOrcamento(ocupado ? { ...o, numero: 0 } : o)
      if (devolve && !ocupado) await atualizarConfiguracoes((c) => ({ ...c, orcamento: { ...c.orcamento, proximoNumero: Math.max(c.orcamento.proximoNumero, o.numero + 1) } }))
    }
  })
}

// Clientes e veículos

export async function salvarCliente(c: Cliente): Promise<Cliente> {
  const salvo = { ...c, criadoEm: c.criadoEm || agora(), atualizadoEm: agora() }
  await banco.clientes.put(salvo)
  return salvo
}

export async function salvarVeiculo(v: Veiculo): Promise<Veiculo> {
  const salvo = { ...v, criadoEm: v.criadoEm || agora(), atualizadoEm: agora() }
  await banco.veiculos.put(salvo)
  return salvo
}

/** Remove cliente e veículos. Os orçamentos guardam cópia dos dados e continuam no histórico. */
export async function excluirCliente(id: ID): Promise<Desfazer> {
  return banco.transaction('rw', banco.clientes, banco.veiculos, async () => {
    const cliente = await banco.clientes.get(id)
    const veiculos = await banco.veiculos.where('clienteId').equals(id).toArray()
    await banco.clientes.delete(id)
    await banco.veiculos.bulkDelete(veiculos.map((v) => v.id))
    return async () => {
      if (cliente) await banco.clientes.put(cliente)
      await banco.veiculos.bulkPut(veiculos)
    }
  })
}

export async function excluirVeiculo(id: ID): Promise<Desfazer> {
  const veiculo = await banco.veiculos.get(id)
  await banco.veiculos.delete(id)
  return async () => {
    if (veiculo) await banco.veiculos.put(veiculo)
  }
}

// Catálogo

export async function proximoCodigo(categoria: Categoria): Promise<string> {
  const prefixo = categoria.prefixo || 'PEC'
  const pecas = await banco.pecas.where('codigoInterno').startsWith(`${prefixo}-`).toArray()
  return montarCodigo(prefixo, proximaSequencia(pecas, prefixo))
}

/** `foto`: texto grava, nulo remove, indefinido mantém como está. */
export async function salvarPeca(p: Peca, foto?: string | null): Promise<Peca> {
  return banco.transaction('rw', banco.pecas, banco.fotos, banco.categorias, async () => {
    let codigoInterno = p.codigoInterno.trim()
    if (!codigoInterno) {
      const categoria = await banco.categorias.get(p.categoriaId)
      if (categoria) codigoInterno = await proximoCodigo(categoria)
    }
    const salva: Peca = {
      ...p,
      codigoInterno,
      temFoto: foto === undefined ? p.temFoto : Boolean(foto),
      criadoEm: p.criadoEm || agora(),
      atualizadoEm: agora(),
    }
    if (foto) await banco.fotos.put({ id: p.id, imagem: foto })
    else if (foto === null) await banco.fotos.delete(p.id)
    await banco.pecas.put(salva)
    return salva
  })
}

/** Peças diferentes não podem ter o mesmo código interno. */
export async function codigoEmUso(codigo: string, ignorar: ID): Promise<Peca | undefined> {
  const c = codigo.trim()
  if (!c) return undefined
  return banco.pecas.where('codigoInterno').equalsIgnoreCase(c).filter((p) => p.id !== ignorar).first()
}

export async function excluirPeca(id: ID): Promise<Desfazer> {
  return banco.transaction('rw', banco.pecas, banco.fotos, async () => {
    const peca = await banco.pecas.get(id)
    const foto = await banco.fotos.get(id)
    await banco.pecas.delete(id)
    await banco.fotos.delete(id)
    return async () => {
      if (peca) await banco.pecas.put(peca)
      if (foto) await banco.fotos.put(foto)
    }
  })
}

export async function salvarServico(s: Servico): Promise<Servico> {
  const salvo = { ...s, criadoEm: s.criadoEm || agora(), atualizadoEm: agora() }
  await banco.servicos.put(salvo)
  return salvo
}

export async function excluirServico(id: ID): Promise<Desfazer> {
  const servico = await banco.servicos.get(id)
  await banco.servicos.delete(id)
  return async () => {
    if (servico) await banco.servicos.put(servico)
  }
}

/** Conta o uso para que os itens frequentes apareçam primeiro na busca. */
export async function registrarUso(tipo: 'peca' | 'servico', id: ID): Promise<void> {
  if (!id) return
  if (tipo === 'peca') await banco.pecas.where('id').equals(id).modify((x) => void x.usos++)
  else await banco.servicos.where('id').equals(id).modify((x) => void x.usos++)
}

export const salvarCategoria = (c: Categoria) => banco.categorias.put(c)

/** Só exclui categoria vazia; devolve quantos itens a impedem. */
export async function excluirCategoria(id: ID): Promise<number> {
  return banco.transaction('rw', banco.categorias, banco.pecas, banco.servicos, async () => {
    const itens = (await banco.pecas.where('categoriaId').equals(id).count()) + (await banco.servicos.where('categoriaId').equals(id).count())
    if (!itens) await banco.categorias.delete(id)
    return itens
  })
}

// Fornecedores

export async function salvarFornecedor(f: Fornecedor): Promise<Fornecedor> {
  const salvo = { ...f, criadoEm: f.criadoEm || agora(), atualizadoEm: agora() }
  await banco.fornecedores.put(salvo)
  return salvo
}

export async function excluirFornecedor(id: ID): Promise<Desfazer> {
  return banco.transaction('rw', banco.fornecedores, banco.pecas, async () => {
    const fornecedor = await banco.fornecedores.get(id)
    const ligadas = await banco.pecas.where('fornecedorId').equals(id).primaryKeys()
    await banco.pecas.where('fornecedorId').equals(id).modify({ fornecedorId: '' })
    await banco.fornecedores.delete(id)
    return async () => {
      if (fornecedor) await banco.fornecedores.put(fornecedor)
      await banco.pecas.where('id').anyOf(ligadas).modify({ fornecedorId: id })
    }
  })
}

// Configurações

export async function atualizarConfiguracoes(mudar: (c: Configuracoes) => Configuracoes): Promise<void> {
  await banco.transaction('rw', banco.configuracoes, async () => {
    const atual = await banco.configuracoes.get('app')
    if (atual) await banco.configuracoes.put(mudar(atual))
  })
}
