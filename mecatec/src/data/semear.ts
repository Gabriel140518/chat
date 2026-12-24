/** Prepara o banco na primeira abertura e acrescenta novidades do catálogo nas atualizações. */
import { montarCodigo } from '@/catalogo/modelo'
import { VERSAO_CATALOGO } from '@/catalogo/versao'
import { configuracoesPadrao } from '@/config/padroes'
import type { Peca } from '@/domain/tipos'
import { banco, gravarMeta, lerMeta } from './banco'
import { orcamentoDeDemonstracao } from './demonstracao'

interface MetaCatalogo {
  versao: number
  /** Tudo que já foi entregue: o que a oficina excluiu não volta. */
  entregues: string[]
}

export function proximaSequencia(pecas: readonly Pick<Peca, 'codigoInterno'>[], prefixo: string): number {
  let maior = 0
  for (const { codigoInterno } of pecas) {
    const m = codigoInterno.startsWith(`${prefixo}-`) && codigoInterno.slice(prefixo.length + 1).match(/^\d+$/)
    if (m) maior = Math.max(maior, Number(m[0]))
  }
  return maior + 1
}

export async function prepararBanco(): Promise<void> {
  await banco.open()
  if (!(await banco.configuracoes.get('app'))) await banco.configuracoes.add(configuracoesPadrao())
  await atualizarCatalogo()
  if (!(await lerMeta('demonstracaoCriada', false))) {
    const config = (await banco.configuracoes.get('app'))!
    await banco.transaction('rw', banco.orcamentos, banco.meta, async () => {
      if (await lerMeta('demonstracaoCriada', false)) return
      await banco.orcamentos.add(orcamentoDeDemonstracao(config))
      await gravarMeta('demonstracaoCriada', true)
    })
  }
}

export async function atualizarCatalogo(): Promise<void> {
  if ((await lerMeta<MetaCatalogo>('catalogo', { versao: 0, entregues: [] })).versao >= VERSAO_CATALOGO) return
  // Só quem precisa do catálogo inicial baixa e processa o arquivo.
  const { construirCatalogo } = await import('@/catalogo')
  const novo = construirCatalogo(new Date().toISOString())
  await banco.transaction('rw', banco.categorias, banco.pecas, banco.servicos, banco.meta, async () => {
    const meta = await lerMeta<MetaCatalogo>('catalogo', { versao: 0, entregues: [] })
    if (meta.versao >= VERSAO_CATALOGO) return
    const entregues = new Set(meta.entregues)
    const inedito = <T extends { id: string }>(lista: T[]) => lista.filter((x) => !entregues.has(x.id))
    const categorias = inedito(novo.categorias)
    const servicos = inedito(novo.servicos)
    let pecas = inedito(novo.pecas)
    if (meta.versao > 0) {
      // Em uma atualização, o código continua de onde a numeração da oficina parou.
      const existentes = await banco.pecas.toArray()
      const sequencias = new Map<string, number>()
      pecas = pecas.map((p) => {
        const prefixo = p.codigoInterno.split('-')[0]!
        const n = sequencias.get(prefixo) ?? proximaSequencia(existentes, prefixo)
        sequencias.set(prefixo, n + 1)
        return { ...p, codigoInterno: montarCodigo(prefixo, n) }
      })
    }
    await banco.categorias.bulkPut(categorias)
    await banco.pecas.bulkPut(pecas)
    await banco.servicos.bulkPut(servicos)
    await gravarMeta('catalogo', {
      versao: VERSAO_CATALOGO,
      entregues: [...entregues, ...[...categorias, ...pecas, ...servicos].map((x) => x.id)],
    } satisfies MetaCatalogo)
  })
}
