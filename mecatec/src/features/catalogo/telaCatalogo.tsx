/** Catálogo de peças e de serviços: categorias, busca e cadastro. */
import { ChevronLeft, PackageSearch, Plus } from 'lucide-react'
import { useDeferredValue, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useCatalogo } from '@/app/catalogo'
import { useBuscaLembrada, useDados } from '@/app/dados'
import { buscar, type Indexado } from '@/domain/busca'
import type { Peca, Servico, TipoCatalogo } from '@/domain/tipos'
import { formatarItens } from '@/domain/validacao'
import { Botao, BotaoIcone, Selo, Vazio } from '@/ui/base'
import { Busca, Filtros, Segmentos } from '@/ui/campos'
import { IconeCategoria } from '@/ui/icones'
import { Pagina } from '@/ui/layout'
import { ListaProgressiva } from '../clientes/telas'
import { bonusDeUso, ehPeca, ResumoDoItem } from './comum'

export const caminhoDoItem = (x: Peca | Servico) => (ehPeca(x) ? `/catalogo/pecas/${x.id}` : `/catalogo/servicos/${x.id}`)

export function TelaCatalogo() {
  const { categorias } = useDados()
  const catalogo = useCatalogo()
  const navegar = useNavigate()
  const [parametros, setParametros] = useSearchParams()
  const tipo: TipoCatalogo = parametros.get('tipo') === 'servico' ? 'servico' : 'peca'
  const categoriaId = parametros.get('categoria') ?? ''
  const sub = parametros.get('sub') ?? ''
  const [busca, setBusca] = useBuscaLembrada('catalogo')
  const consulta = useDeferredValue(busca)
  const porId = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias])
  const categoria = porId.get(categoriaId)
  const indice = (catalogo?.[tipo] ?? []) as Indexado<Peca | Servico>[]

  const ir = (novos: Record<string, string>) => setParametros({ ...(tipo === 'servico' ? { tipo } : {}), ...novos }, { replace: !novos.categoria })
  const contagem = useMemo(() => {
    const m = new Map<string, number>()
    for (const { item } of indice) m.set(item.categoriaId, (m.get(item.categoriaId) ?? 0) + 1)
    return m
  }, [indice])
  const achados = useMemo(() => {
    if (!consulta.trim() && !categoriaId) return []
    const base = categoriaId ? indice.filter(({ item }) => item.categoriaId === categoriaId && (!sub || (ehPeca(item) && item.subcategoria === sub))) : indice
    return buscar(base, consulta, { bonus: bonusDeUso })
  }, [indice, consulta, categoriaId, sub])

  const criar = () => navegar(`/catalogo/${tipo === 'peca' ? 'pecas' : 'servicos'}/novo${categoriaId ? `?categoria=${categoriaId}` : ''}`, { state: { nome: busca.trim() } })
  const subs = categoria?.subcategorias.filter((s) => indice.some(({ item }) => item.categoriaId === categoriaId && ehPeca(item) && item.subcategoria === s)) ?? []

  return (
    <Pagina
      titulo="Catálogo"
      acao={<BotaoIcone icone={Plus} rotulo={tipo === 'peca' ? 'Nova peça' : 'Novo serviço'} tamanho={26} className="text-destaque" onClick={criar} />}
      fixo={
        <div className="grid gap-2.5">
          <Segmentos rotulo="Tipo de catálogo" valor={tipo} aoMudar={(t) => { setParametros(t === 'servico' ? { tipo: t } : {}, { replace: true }); setBusca('') }} opcoes={[{ valor: 'peca', nome: 'Peças' }, { valor: 'servico', nome: 'Serviços' }]} />
          <Busca valor={busca} aoMudar={setBusca} rotulo={tipo === 'peca' ? 'Buscar peça' : 'Buscar serviço'} exemplo={tipo === 'peca' ? 'Nome, código, marca ou medida' : 'Serviço ou sistema'} />
        </div>
      }
    >
      {categoria && (
        <div className="mb-3">
          <button type="button" onClick={() => ir({})} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-destaque">
            <ChevronLeft size={19} aria-hidden />
            Todas as categorias
          </button>
          <div className="mt-1 flex items-center gap-3">
            <Selo>
              <IconeCategoria nome={categoria.icone} />
            </Selo>
            <h2 className="font-display text-lg font-semibold">{categoria.nome}</h2>
          </div>
          {subs.length > 1 && (
            <div className="mt-2.5">
              <Filtros rotulo="Subcategoria" valor={sub} aoMudar={(s) => setParametros({ categoria: categoriaId, ...(s ? { sub: s } : {}) }, { replace: true })} opcoes={[{ valor: '', nome: 'Todas' }, ...subs.map((s) => ({ valor: s, nome: s }))]} />
            </div>
          )}
        </div>
      )}
      {!consulta.trim() && !categoria ? (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {categorias
            .filter((c) => c.tipo === tipo)
            .map((c) => (
              <li key={c.id}>
                <Link to={`/catalogo?${new URLSearchParams({ ...(tipo === 'servico' ? { tipo } : {}), categoria: c.id })}`} className="chapa flex h-full min-h-29 flex-col gap-2.5 p-3.5 active:bg-chapa3">
                  <Selo>
                    <IconeCategoria nome={c.icone} />
                  </Selo>
                  <span>
                    <span className="block text-sm leading-tight font-semibold">{c.nome}</span>
                    <span className="numeros mt-0.5 block text-xs text-fraca">{formatarItens(contagem.get(c.id) ?? 0)}</span>
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      ) : achados.length ? (
        <>
          <p className="mb-2.5 text-sm text-fraca">
            {achados.length} {achados.length === 1 ? 'item' : 'itens'}
          </p>
          <ListaProgressiva key={`${consulta}${categoriaId}${sub}`} itens={achados}>
            {(x) => (
              <li key={x.id}>
                <Link to={caminhoDoItem(x)} className="flex items-center gap-3.5 px-4 py-3 active:bg-chapa3">
                  <ResumoDoItem item={x} categoria={porId.get(x.categoriaId)} />
                </Link>
              </li>
            )}
          </ListaProgressiva>
        </>
      ) : (
        catalogo && (
          <Vazio icone={<PackageSearch size={38} aria-hidden />} titulo={consulta ? `Nada encontrado para “${consulta}”` : 'Categoria vazia'} acao={<Botao icone={Plus} onClick={criar}>{tipo === 'peca' ? 'Cadastrar peça' : 'Cadastrar serviço'}</Botao>}>
            {consulta ? 'Confira a grafia ou cadastre o item. A busca aceita nome, código, marca, veículo, motor, medida e rosca.' : undefined}
          </Vazio>
        )
      )}
    </Pagina>
  )
}
