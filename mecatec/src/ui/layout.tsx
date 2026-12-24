/** Estrutura das telas: barra superior, conteúdo e barra de abas. */
import { ChevronLeft, FileText, House, Plus, Users, Wrench } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { BotaoIcone, cx } from './base'

/** Volta uma tela; se o aplicativo abriu direto aqui, vai para a tela informada. */
export function useVoltar(padrao: string) {
  const navegar = useNavigate()
  return () => {
    const indice = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (indice > 0) navegar(-1)
    else navegar(padrao, { replace: true })
  }
}

interface PropsPagina {
  titulo: ReactNode
  /** Tela para onde o botão voltar leva quando não há histórico. */
  voltar?: string
  aoVoltar?: () => void
  acao?: ReactNode
  /** Conteúdo preso ao topo, abaixo do título: busca, etapas. */
  fixo?: ReactNode
  /** Barra de ação presa à base. Substitui a barra de abas. */
  rodape?: ReactNode
  abas?: boolean
  children: ReactNode
}

export function Pagina({ titulo, voltar, aoVoltar, acao, fixo, rodape, abas = !rodape, children }: PropsPagina) {
  const retornar = useVoltar(voltar ?? '/')
  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl">
      <header className="sticky top-0 z-30 border-b border-linha bg-fundo pt-(--seguro-topo)">
        <div className={cx('flex min-h-14 items-center gap-1 pr-2', voltar || aoVoltar ? 'pl-1' : 'pl-4')}>
          {(voltar || aoVoltar) && <BotaoIcone icone={ChevronLeft} rotulo="Voltar" tamanho={27} onClick={aoVoltar ?? retornar} />}
          <h1 className="min-w-0 flex-1 truncate font-display text-lg font-semibold">{titulo}</h1>
          {acao}
        </div>
        {fixo && <div className="px-4 pb-3">{fixo}</div>}
      </header>
      <main className={cx('entra px-4 pt-4', rodape ? 'pb-[calc(8.5rem+var(--seguro-base))]' : 'pb-[calc(7rem+var(--seguro-base))]')}>{children}</main>
      {rodape && (
        <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-chapa">
          <div className="mx-auto max-w-3xl px-4 pt-3 pb-[max(0.75rem,var(--seguro-base))]">{rodape}</div>
        </footer>
      )}
      {abas && <BarraDeAbas />}
    </div>
  )
}

const ABAS = [
  { para: '/', nome: 'Início', Icone: House },
  { para: '/orcamentos', nome: 'Orçamentos', Icone: FileText },
  null,
  { para: '/clientes', nome: 'Clientes', Icone: Users },
  { para: '/catalogo', nome: 'Catálogo', Icone: Wrench },
] as const

export function BarraDeAbas() {
  const navegar = useNavigate()
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-chapa pb-(--seguro-base) [html[data-teclado]_&]:hidden">
      <ul className="mx-auto grid max-w-xl grid-cols-5 items-end">
        {ABAS.map((aba) =>
          aba ? (
            <li key={aba.para}>
              <NavLink to={aba.para} end={aba.para === '/'} className={({ isActive }) => cx('relative flex min-h-15 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-semibold transition active:opacity-60', isActive ? 'text-tinta' : 'text-fraca')}>
                {({ isActive }) => (
                  <>
                    <span className={cx('absolute top-0 h-0.5 w-9 rounded-full bg-destaque transition-opacity', isActive ? 'opacity-100' : 'opacity-0')} aria-hidden />
                    <aba.Icone size={23} strokeWidth={1.8} className={isActive ? 'text-destaque' : undefined} aria-hidden />
                    {aba.nome}
                  </>
                )}
              </NavLink>
            </li>
          ) : (
            <li key="novo" className="grid justify-items-center">
              <button type="button" aria-label="Novo orçamento" className="base-m -mt-4 mb-1.5 h-13 w-[min(4.75rem,19vw)]" onClick={() => navegar('/orcamentos/novo/editar')}>
                <Plus size={27} strokeWidth={2.2} aria-hidden />
              </button>
            </li>
          ),
        )}
      </ul>
    </nav>
  )
}
