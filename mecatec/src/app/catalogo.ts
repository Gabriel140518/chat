/** Catálogo em memória, com o índice de busca pronto e atualizado a cada mudança. */
import { liveQuery } from 'dexie'
import { useSyncExternalStore } from 'react'
import { banco } from '@/data/banco'
import { indexarPeca, indexarServico, type Indexado } from '@/domain/busca'
import type { ID, Peca, Servico } from '@/domain/tipos'

export interface CatalogoEmMemoria {
  peca: Indexado<Peca>[]
  servico: Indexado<Servico>[]
  pecas: Map<ID, Peca>
  servicos: Map<ID, Servico>
}

let atual: CatalogoEmMemoria | null = null
let assinado = false
const ouvintes = new Set<() => void>()
const prontos = new Map<ID, { chave: string; doc: Indexado<unknown> }>()

/** Reindexa só o que mudou: são mais de mil itens. */
function reaproveitar<T extends Peca | Servico>(item: T, categoria: string, indexar: () => Indexado<T>): Indexado<T> {
  const chave = `${item.atualizadoEm}|${item.usos}|${categoria}`
  const pronto = prontos.get(item.id)
  if (pronto?.chave === chave) return pronto.doc as Indexado<T>
  const doc = indexar()
  prontos.set(item.id, { chave, doc })
  return doc
}

export function aquecerCatalogo() {
  if (assinado) return
  assinado = true
  liveQuery(() => Promise.all([banco.pecas.toArray(), banco.servicos.toArray(), banco.categorias.toArray()])).subscribe({
    next: ([pecas, servicos, categorias]) => {
      const porId = new Map(categorias.map((c) => [c.id, c]))
      atual = {
        peca: pecas.map((p) => reaproveitar(p, porId.get(p.categoriaId)?.nome ?? '', () => indexarPeca(p, porId.get(p.categoriaId)))),
        servico: servicos.map((s) => reaproveitar(s, porId.get(s.categoriaId)?.nome ?? '', () => indexarServico(s, porId.get(s.categoriaId)))),
        pecas: new Map(pecas.map((p) => [p.id, p])),
        servicos: new Map(servicos.map((s) => [s.id, s])),
      }
      for (const f of ouvintes) f()
    },
    error: (erro) => {
      console.error('Falha ao ler o catálogo', erro)
      assinado = false
    },
  })
}

export function useCatalogo(): CatalogoEmMemoria | null {
  return useSyncExternalStore(
    (f) => {
      aquecerCatalogo()
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => atual,
  )
}
