/** Gera as páginas do orçamento em PNG e as mantém prontas para compartilhar. */
import { useEffect, useState } from 'react'
import { useDados } from '@/app/dados'
import type { PaginaGerada } from '@/documento/gerar'
import type { Configuracoes, DocumentoOrcamento } from '@/domain/tipos'

export interface PaginaPronta extends PaginaGerada {
  url: string
}

interface Pronto {
  chave: string
  paginas: PaginaPronta[]
}

/** Só o último orçamento fica em memória: cada página em alta resolução é pesada. */
let guardado: Pronto | null = null

const aparencia = (c: Configuracoes) => `${c.logotipo.modo}|${c.logotipo.imagem.length}|${c.logotipo.imagem.slice(-24)}|${c.cores.destaque}|${c.cores.documento}`

export function useImagens(documento: DocumentoOrcamento | undefined, identidade: string) {
  const { config } = useDados()
  const chave = documento ? `${identidade}|${aparencia(config)}` : ''
  const [pronto, setPronto] = useState<Pronto | null>(guardado)
  const [erro, setErro] = useState<unknown>(null)
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    if (!documento || guardado?.chave === chave) {
      setPronto(guardado)
      return
    }
    let valido = true
    setErro(null)
    // Um quadro de folga: a tela mostra o aviso de progresso antes do trabalho pesado.
    const espera = setTimeout(async () => {
      try {
        const { gerarImagens } = await import('@/documento/gerar')
        const paginas = await gerarImagens(documento, config)
        if (!valido) return
        for (const p of guardado?.paginas ?? []) URL.revokeObjectURL(p.url)
        guardado = { chave, paginas: paginas.map((p) => ({ ...p, url: URL.createObjectURL(p.arquivo) })) }
        setPronto(guardado)
      } catch (e) {
        console.error('Falha ao gerar a imagem', e)
        if (valido) setErro(e)
      }
    }, 60)
    return () => {
      valido = false
      clearTimeout(espera)
    }
  }, [chave, tentativa])

  return {
    paginas: pronto?.chave === chave ? pronto.paginas : null,
    erro,
    tentarDeNovo: () => setTentativa((n) => n + 1),
  }
}
