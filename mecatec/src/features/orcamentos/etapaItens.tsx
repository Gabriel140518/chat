/** Etapas 3 e 4: peças do catálogo, serviços e itens avulsos. */
import { Check, PackagePlus, PencilLine, Plus } from 'lucide-react'
import { useDeferredValue, useMemo, useRef, useState } from 'react'
import { useCatalogo } from '@/app/catalogo'
import { useDados } from '@/app/dados'
import { salvarPeca, salvarServico } from '@/data/repositorio'
import { buscar, type Indexado } from '@/domain/busca'
import { calcularLinha } from '@/domain/calculo'
import { formatarMoeda, formatarPercentual, formatarQuantidade, UMA_UNIDADE } from '@/domain/dinheiro'
import type { ItemOrcamento, Orcamento, Peca, Servico, TipoCatalogo } from '@/domain/tipos'
import { avisar, avisarErro } from '@/ui/avisos'
import { Botao, cx, Lista, Secao, Selo } from '@/ui/base'
import { Busca, Filtros } from '@/ui/campos'
import { bonusParaVeiculo, ehPeca, ResumoDoItem } from '../catalogo/comum'
import { FolhaItem, itemAvulso, itemDaPeca, itemDoServico } from './folhaItem'
import type { Mudar } from './useEditor'

const TEXTOS = {
  peca: { busca: 'Buscar peça', exemplo: 'Peça, código ou aplicação', adicionados: 'Peças no orçamento', avulso: 'Peça avulsa', sugestoes: 'Mais comuns' },
  servico: { busca: 'Buscar serviço', exemplo: 'Serviço ou sistema', adicionados: 'Serviços no orçamento', avulso: 'Serviço avulso', sugestoes: 'Mais comuns' },
}

interface Edicao {
  item: ItemOrcamento
  novo: boolean
  origem?: Peca | Servico
}

export const trocarItem = (o: Orcamento, item: ItemOrcamento): Orcamento => ({ ...o, itens: o.itens.map((i) => (i.id === item.id ? item : i)) })
export const removerItem = (o: Orcamento, id: string): Orcamento => ({ ...o, itens: o.itens.filter((i) => i.id !== id) })

/** Grava no catálogo o preço definido durante o orçamento, quando a pessoa pede. */
export async function gravarPreco(origem: Peca | Servico, item: ItemOrcamento) {
  try {
    if (ehPeca(origem)) await salvarPeca({ ...origem, preco: item.unitario, custo: item.custo ?? origem.custo })
    else await salvarServico({ ...origem, preco: item.unitario })
  } catch (erro) {
    avisarErro('O item entrou no orçamento, mas o preço não foi gravado no catálogo.', erro)
  }
}

/** Desconto de linha escrito por extenso, para listas. */
export function textoDoDesconto(i: ItemOrcamento): string {
  const { desconto } = calcularLinha(i)
  if (!desconto) return ''
  return i.desconto!.tipo === 'percentual' ? `${formatarPercentual(i.desconto!.quantia)} de desconto` : `${formatarMoeda(desconto)} de desconto`
}

export function LinhaDoItem({ item: i, aoTocar }: { item: ItemOrcamento; aoTocar: () => void }) {
  const linha = calcularLinha(i)
  return (
    <li>
      <button type="button" onClick={aoTocar} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left active:bg-chapa3">
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-semibold break-words">{i.descricao}</span>
          <span className="mt-0.5 block text-sm text-fraca tabular-nums">
            {[i.codigo, `${formatarQuantidade(i.quantidade)}${i.tipo === 'peca' ? `\u00a0${i.unidade}` : ''}\u00a0×\u00a0${formatarMoeda(i.unitario)}`].filter(Boolean).join(' · ')}
          </span>
          {linha.desconto > 0 && <span className="block text-sm text-ok tabular-nums">{textoDoDesconto(i)}</span>}
        </span>
        <span className="numeros shrink-0 font-semibold">{formatarMoeda(linha.total)}</span>
        <PencilLine size={18} className="shrink-0 text-fraca" aria-hidden />
      </button>
    </li>
  )
}

export function EtapaItens({ orcamento: o, tipo, mudar }: { orcamento: Orcamento; tipo: TipoCatalogo; mudar: Mudar }) {
  const { categorias } = useDados()
  const catalogo = useCatalogo()
  const [busca, setBusca] = useState('')
  const [categoria, setCategoria] = useState('')
  const [limite, setLimite] = useState(30)
  const [edicao, setEdicao] = useState<Edicao | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const consulta = useDeferredValue(busca)
  const textos = TEXTOS[tipo]
  const itens = o.itens.filter((i) => i.tipo === tipo)
  const doTipo = categorias.filter((c) => c.tipo === tipo)
  const porId = useMemo(() => new Map(categorias.map((c) => [c.id, c])), [categorias])

  const achados = useMemo(() => {
    if (!catalogo) return []
    const indice = catalogo[tipo] as Indexado<Peca | Servico>[]
    return buscar(categoria ? indice.filter((d) => d.item.categoriaId === categoria) : indice, consulta, { bonus: bonusParaVeiculo(o.veiculo) })
  }, [catalogo, tipo, categoria, consulta, o.veiculo])
  const visiveis = achados.slice(0, busca || categoria ? limite : 12)
  const jaTem = (id: string) => itens.filter((i) => i.catalogoId === id).reduce((s, i) => s + i.quantidade, 0)

  function adicionar(x: Peca | Servico) {
    const item = ehPeca(x) ? itemDaPeca(x) : itemDoServico(x)
    if (x.preco === null) return setEdicao({ item, novo: true, origem: x })
    mudar((ant) => {
      // Tocar de novo no mesmo item soma uma unidade, em vez de repetir a linha.
      const igual = ant.itens.find((i) => i.catalogoId === x.id && i.unitario === x.preco && !i.desconto)
      return igual ? trocarItem(ant, { ...igual, quantidade: igual.quantidade + UMA_UNIDADE }) : { ...ant, itens: [...ant.itens, item] }
    })
    avisar(`${x.nome} no orçamento.`)
    limparBusca()
  }

  /** Limpa a busca e devolve o cursor a ela, pronta para o próximo item. */
  function limparBusca() {
    if (!busca) return
    setBusca('')
    if (document.activeElement?.tagName === 'INPUT') caixa.current?.querySelector('input')?.focus()
  }

  return (
    <>
      <div ref={caixa}>
        <Busca
          valor={busca}
          aoMudar={(v) => {
            setBusca(v)
            setLimite(30)
          }}
          rotulo={textos.busca}
          exemplo={textos.exemplo}
        />
      </div>
      <div className="mt-2.5">
        <Filtros rotulo="Categoria" valor={categoria} aoMudar={(c) => { setCategoria(c === categoria ? '' : c); setLimite(30) }} opcoes={[{ valor: '', nome: 'Todas' }, ...doTipo.map((c) => ({ valor: c.id, nome: c.nome }))]} />
      </div>

      {itens.length > 0 && !busca && !categoria && (
        <Secao className="mt-4!" titulo={textos.adicionados} acao={<span className="numeros font-semibold">{formatarMoeda(itens.reduce((s, i) => s + calcularLinha(i).total, 0))}</span>}>
          <Lista>
            {itens.map((i) => (
              <LinhaDoItem key={i.id} item={i} aoTocar={() => setEdicao({ item: i, novo: false, origem: catalogo?.pecas.get(i.catalogoId) ?? catalogo?.servicos.get(i.catalogoId) })} />
            ))}
          </Lista>
        </Secao>
      )}

      <Secao
        className="mt-4!"
        titulo={busca ? `${achados.length} ${achados.length === 1 ? 'resultado' : 'resultados'}` : categoria ? porId.get(categoria)?.nome : textos.sugestoes}
        acao={
          <Botao tom="texto" tamanho="p" icone={PackagePlus} onClick={() => setEdicao({ item: itemAvulso(tipo, busca), novo: true })}>
            {textos.avulso}
          </Botao>
        }
      >
        <Lista>
          {visiveis.map((x) => {
            const quantidade = jaTem(x.id)
            return (
              <li key={x.id}>
                <button type="button" onClick={() => adicionar(x)} className="flex w-full items-center gap-3.5 px-4 py-3 active:bg-chapa3">
                  <ResumoDoItem
                    item={x}
                    categoria={porId.get(x.categoriaId)}
                    veiculo={o.veiculo}
                    fim={
                      <span className={cx('mt-1.5 ml-auto flex min-h-7 w-fit items-center gap-1 rounded-sm px-2 text-xs font-semibold', quantidade ? 'bg-ok/15 text-ok' : 'bg-destaque/12 text-destaque')}>
                        {quantidade ? <Check size={14} strokeWidth={3} aria-hidden /> : <Plus size={14} strokeWidth={3} aria-hidden />}
                        {quantidade ? formatarQuantidade(quantidade) : 'Incluir'}
                      </span>
                    }
                  />
                </button>
              </li>
            )
          })}
          {busca && (
            <li>
              <button type="button" onClick={() => setEdicao({ item: itemAvulso(tipo, busca), novo: true })} className="flex min-h-16 w-full items-center gap-3.5 px-4 py-3 text-left active:bg-chapa3">
                <Selo>
                  <PackagePlus size={22} aria-hidden />
                </Selo>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold break-words">Usar “{busca.trim()}”</span>
                  <span className="mt-0.5 block text-sm text-fraca">Item avulso, só neste orçamento</span>
                </span>
              </button>
            </li>
          )}
        </Lista>
        {(busca || categoria) && achados.length > limite && (
          <Botao tom="contorno" largo className="mt-3" onClick={() => setLimite(limite + 60)}>
            Mostrar mais ({achados.length - limite})
          </Botao>
        )}
      </Secao>

      {edicao && (
        <FolhaItem
          key={edicao.item.id}
          inicial={edicao.item}
          novo={edicao.novo}
          origem={edicao.origem}
          aoFechar={() => setEdicao(null)}
          aoRemover={edicao.novo ? undefined : () => mudar((x) => removerItem(x, edicao.item.id))}
          aoConfirmar={(item, salvarPreco) => {
            mudar((x) => (edicao.novo ? { ...x, itens: [...x.itens, item] } : trocarItem(x, item)))
            if (salvarPreco && edicao.origem) void gravarPreco(edicao.origem, item)
            if (edicao.novo) {
              avisar(`${item.descricao} no orçamento.`)
              setBusca('')
            }
          }}
        />
      )}
    </>
  )
}
