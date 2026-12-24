import { ShieldCheck, ShieldQuestion } from 'lucide-react'
import type { ReactNode } from 'react'
import { relevanciaInicial } from '@/catalogo/comuns'
import { compatibilidade } from '@/domain/busca'
import { formatarMoeda } from '@/domain/dinheiro'
import type { Categoria, DadosVeiculo, Peca, Servico } from '@/domain/tipos'
import { formatarDuracao } from '@/domain/validacao'
import { Etiqueta, Selo } from '@/ui/base'
import { IconeCategoria } from '@/ui/icones'

export const ehPeca = (x: Peca | Servico): x is Peca => 'codigoInterno' in x

/** Itens corriqueiros sobem nas sugestões e desempatam a busca. */
export const bonusDeUso = (x: Peca | Servico) => relevanciaInicial(x.id) / 12

/** Peça com aplicação cadastrada para o veículo do orçamento sobe na busca. */
export const bonusParaVeiculo = (veiculo: DadosVeiculo | null) => (x: Peca | Servico) => {
  const c = ehPeca(x) ? compatibilidade(x, veiculo) : null
  return bonusDeUso(x) + (c === 'verificada' ? 6 : c === 'informada' ? 3 : 0)
}

export function SeloDeAplicacao({ peca, veiculo }: { peca: Peca; veiculo: DadosVeiculo | null }) {
  const c = compatibilidade(peca, veiculo)
  if (!c) return null
  return c === 'verificada' ? (
    <Etiqueta tom="ok">
      <ShieldCheck size={15} aria-hidden />
      Aplicação verificada
    </Etiqueta>
  ) : (
    <Etiqueta tom="alerta">
      <ShieldQuestion size={15} aria-hidden />
      Aplicação a conferir
    </Etiqueta>
  )
}

/** Conteúdo de uma linha do catálogo, usado na lista e dentro do orçamento. */
export function ResumoDoItem({ item, categoria, veiculo = null, fim }: { item: Peca | Servico; categoria?: Categoria; veiculo?: DadosVeiculo | null; fim?: ReactNode }) {
  const detalhe = ehPeca(item)
    ? [item.codigoInterno, item.marca, item.medida || item.rosca || item.diametro].filter(Boolean).join(' · ')
    : [categoria?.nome, item.tempoMinutos && formatarDuracao(item.tempoMinutos)].filter(Boolean).join(' · ')
  return (
    <>
      <Selo>
        <IconeCategoria nome={categoria?.icone ?? (ehPeca(item) ? 'peca' : 'servico')} tamanho={24} />
      </Selo>
      <span className="min-w-0 flex-1 text-left">
        <span className="block leading-snug font-semibold break-words">{item.nome}</span>
        <span className="mt-0.5 block text-sm text-fraca">{detalhe}</span>
        {ehPeca(item) && veiculo && (
          <span className="mt-1.5 block empty:hidden">
            <SeloDeAplicacao peca={item} veiculo={veiculo} />
          </span>
        )}
      </span>
      <span className="shrink-0 text-right">
        <span className={item.preco === null ? 'text-sm text-fraca' : 'numeros font-semibold'}>{item.preco === null ? 'Sem preço' : formatarMoeda(item.preco)}</span>
        {fim}
      </span>
    </>
  )
}
