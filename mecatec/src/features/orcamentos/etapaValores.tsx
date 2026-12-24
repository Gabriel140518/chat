/** Etapa 5: revisão de quantidades, preços, descontos e totais. */
import { Eye, EyeOff, Lock, PencilLine, Plus, ReceiptText } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { useCatalogo } from '@/app/catalogo'
import { calcular, calcularInterno, calcularLinha, NOME_DA_BASE } from '@/domain/calculo'
import { formatarMoeda, formatarPercentual } from '@/domain/dinheiro'
import { descreverDescontoGeral } from '@/domain/orcamento'
import type { BaseDesconto, DescontoGeral, ItemOrcamento, Orcamento } from '@/domain/tipos'
import { Botao, cx, Secao, Vazio } from '@/ui/base'
import { CampoQuantidade, Segmentos } from '@/ui/campos'
import { gravarPreco, removerItem, textoDoDesconto, trocarItem } from './etapaItens'
import { CampoDesconto, FolhaItem } from './folhaItem'
import type { Mudar } from './useEditor'

function CartaoItem({ item: i, mudar, aoEditar }: { item: ItemOrcamento; mudar: Mudar; aoEditar: () => void }) {
  const linha = calcularLinha(i)
  return (
    <li className="px-4 py-3.5">
      <button type="button" onClick={aoEditar} className="flex w-full items-start gap-3 text-left" aria-label={`Editar ${i.descricao}`}>
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-semibold break-words">{i.descricao}</span>
          <span className="mt-0.5 block text-sm text-fraca tabular-nums">{[i.codigo, i.marca, `${formatarMoeda(i.unitario)}${i.tipo === 'peca' ? `/${i.unidade}` : ''}`].filter(Boolean).join(' · ')}</span>
        </span>
        <PencilLine size={19} className="mt-1 shrink-0 text-fraca" aria-hidden />
      </button>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <CampoQuantidade compacto semRotulo rotulo={`Quantidade de ${i.descricao}`} valor={i.quantidade} aoMudar={(quantidade) => mudar((o) => trocarItem(o, { ...i, quantidade }))} />
        <span className="numeros ml-auto text-right">
          {linha.desconto > 0 && <span className="block font-sans text-sm text-ok">{textoDoDesconto(i)}</span>}
          <span className="block text-lg font-semibold">{formatarMoeda(linha.total)}</span>
        </span>
      </div>
    </li>
  )
}

const LinhaResumo = ({ nome, valor, tom, forte }: { nome: ReactNode; valor: string; tom?: 'ok'; forte?: boolean }) => (
  <div className={cx('flex items-baseline justify-between gap-4 py-1.5', tom === 'ok' && 'text-ok')}>
    <dt className={cx(!tom && 'text-suave', forte && 'font-semibold text-tinta')}>{nome}</dt>
    <dd className={cx('numeros shrink-0 font-semibold', forte && 'text-tinta')}>{valor}</dd>
  </div>
)

export function Resumo({ orcamento: o }: { orcamento: Pick<Orcamento, 'itens' | 'desconto'> }) {
  const c = calcular(o.itens, o.desconto)
  const rotulo = descreverDescontoGeral(o.desconto)
  return (
    <div className="chapa p-4">
      <dl>
        <LinhaResumo nome="Total de peças" valor={formatarMoeda(c.pecas)} />
        <LinhaResumo nome="Total de mão de obra" valor={formatarMoeda(c.servicos)} />
        <div className="my-1 border-t border-linha" />
        <LinhaResumo forte nome="Subtotal" valor={formatarMoeda(c.subtotal)} />
        {c.descontoItens > 0 && <LinhaResumo tom="ok" nome="Descontos nos itens" valor={`- ${formatarMoeda(c.descontoItens)}`} />}
        {c.descontoGeral > 0 && <LinhaResumo tom="ok" nome={`Desconto${rotulo ? ` (${rotulo})` : ''}`} valor={`- ${formatarMoeda(c.descontoGeral)}`} />}
      </dl>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1.5 border-t border-linha pt-3">
        <span className="pb-0.5 font-semibold">Total do orçamento</span>
        <strong className="ml-auto font-display text-2xl leading-none font-semibold tabular-nums" data-teste="total">
          {formatarMoeda(c.total)}
        </strong>
      </div>
    </div>
  )
}

/** Custo, margem e resultado: só para a oficina, escondidos até alguém pedir para ver. */
export function PainelInterno({ orcamento: o }: { orcamento: Pick<Orcamento, 'itens' | 'desconto'> }) {
  const [visivel, setVisivel] = useState(false)
  const interno = calcularInterno(o.itens, calcular(o.itens, o.desconto))
  // Custo que falta só pode diminuir o resultado: o número mostrado é o teto.
  const ate = interno.pecasSemCusto > 0 ? 'até ' : ''
  return (
    <div className="mt-4 rounded-lg border border-dashed border-linha2 px-4 py-1.5">
      <button type="button" aria-expanded={visivel} onClick={() => setVisivel(!visivel)} className="flex min-h-13 w-full items-center gap-2.5 text-left">
        <Lock size={18} className="text-fraca" aria-hidden />
        <span className="flex-1">
          <span className="block text-sm font-semibold">Resultado da oficina</span>
          <span className="block text-xs text-fraca">Particular. Nunca aparece no orçamento do cliente.</span>
        </span>
        {visivel ? <EyeOff size={20} className="text-fraca" aria-hidden /> : <Eye size={20} className="text-fraca" aria-hidden />}
      </button>
      {visivel && (
        <dl className="border-t border-linha py-2">
          <LinhaResumo nome="Custo total das peças" valor={formatarMoeda(interno.custoPecas)} />
          {interno.custoServicos > 0 && <LinhaResumo nome="Custo dos serviços" valor={formatarMoeda(interno.custoServicos)} />}
          <LinhaResumo nome="Resultado estimado" valor={`${ate}${formatarMoeda(interno.resultado)}`} />
          <LinhaResumo forte nome="Margem bruta estimada" valor={interno.margem === null ? 'sem base' : `${ate}${formatarPercentual(interno.margem, 1)}`} />
          {interno.pecasSemCusto > 0 && (
            <p className="mt-1 text-xs text-alerta">
              {interno.pecasSemCusto === 1 ? '1 peça está sem custo informado' : `${interno.pecasSemCusto} peças estão sem custo informado`}: complete o custo para ver o resultado real.
            </p>
          )}
        </dl>
      )}
    </div>
  )
}

const SECOES = [
  { tipo: 'peca', titulo: 'Peças e componentes', etapa: 2, adicionar: 'Adicionar peça' },
  { tipo: 'servico', titulo: 'Serviços e mão de obra', etapa: 3, adicionar: 'Adicionar serviço' },
] as const

const BASES = (Object.keys(NOME_DA_BASE) as BaseDesconto[]).map((valor) => ({ valor, nome: valor === 'tudo' ? 'Tudo' : NOME_DA_BASE[valor] }))

export function EtapaValores({ orcamento: o, mudar, irPara }: { orcamento: Orcamento; mudar: Mudar; irPara: (e: number) => void }) {
  const catalogo = useCatalogo()
  const [editando, setEditando] = useState<ItemOrcamento | null>(null)
  const c = calcular(o.itens, o.desconto)
  const base = o.desconto?.base ?? 'tudo'
  const origem = editando && (catalogo?.pecas.get(editando.catalogoId) ?? catalogo?.servicos.get(editando.catalogoId))

  if (!o.itens.length)
    return (
      <Vazio icone={<ReceiptText size={38} aria-hidden />} titulo="Nenhum item ainda" acao={<div className="flex gap-2.5"><Botao onClick={() => irPara(2)}>Peças</Botao><Botao tom="contorno" onClick={() => irPara(3)}>Serviços</Botao></div>}>
        Inclua peças ou serviços para revisar os valores aqui.
      </Vazio>
    )

  const mudarDesconto = (d: Partial<DescontoGeral> | null) =>
    mudar((x) => ({ ...x, desconto: d && { base: 'tudo', tipo: 'percentual', quantia: 0, ...x.desconto, ...d } }))

  return (
    <>
      {SECOES.map((s) => {
        const itens = o.itens.filter((i) => i.tipo === s.tipo)
        return (
          <Secao key={s.tipo} className="mt-0! mb-6" titulo={s.titulo} acao={<Botao tom="texto" tamanho="p" icone={Plus} aria-label={s.adicionar} onClick={() => irPara(s.etapa)}>Incluir</Botao>}>
            {itens.length ? (
              <ul className="chapa divide-y divide-linha">
                {itens.map((i) => (
                  <CartaoItem key={i.id} item={i} mudar={mudar} aoEditar={() => setEditando(i)} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fraca">Nenhum item nesta parte.</p>
            )}
          </Secao>
        )
      })}
      <div className="chapa mb-4 grid gap-3.5 p-4">
        <CampoDesconto rotulo="Desconto geral" desconto={o.desconto} base={c.baseDesconto} aoMudar={mudarDesconto} />
        {o.desconto && (
          <div>
            <p className="mb-1.5 text-sm font-medium text-suave">Aplicar sobre</p>
            <Segmentos rotulo="Base do desconto" valor={base} aoMudar={(b) => mudarDesconto({ base: b })} opcoes={BASES} />
            <p className="mt-2 text-xs text-fraca tabular-nums">
              Disponível nesta base: {formatarMoeda(c.baseDesconto)}
              {c.descontoItens > 0 && ', já sem os descontos dos itens'}.
            </p>
          </div>
        )}
      </div>
      <Resumo orcamento={o} />
      <PainelInterno orcamento={o} />
      {editando && (
        <FolhaItem
          key={editando.id}
          inicial={editando}
          novo={false}
          origem={origem ?? undefined}
          aoFechar={() => setEditando(null)}
          aoRemover={() => mudar((x) => removerItem(x, editando.id))}
          aoConfirmar={(item, salvarPreco) => {
            mudar((x) => trocarItem(x, item))
            if (salvarPreco && origem) void gravarPreco(origem, item)
          }}
        />
      )}
    </>
  )
}
