/** Edição de uma linha do orçamento: quantidade, preço, desconto e custo interno. */
import { ChevronDown, Lock, Sparkles, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '@/app/dados'
import { UNIDADES } from '@/catalogo/modelo'
import { avisoDeDesconto, calcularLinha, maoDeObraSugerida, margemPraticada, precoSugerido } from '@/domain/calculo'
import { CEM_POR_CENTO, formatarMoeda, formatarPercentual, UMA_UNIDADE } from '@/domain/dinheiro'
import { novoId } from '@/domain/orcamento'
import type { Desconto, ItemOrcamento, Peca, Servico, TipoCatalogo } from '@/domain/tipos'
import { formatarDuracao } from '@/domain/validacao'
import { Botao, cx } from '@/ui/base'
import { AreaTexto, CampoDecimal, CampoDinheiro, CampoQuantidade, CampoTexto, Chave, irParaErro, Segmentos, Selecao } from '@/ui/campos'
import { Folha } from '@/ui/folha'

export const itemDaPeca = (p: Peca): ItemOrcamento => ({
  id: novoId(), tipo: 'peca', catalogoId: p.id, descricao: p.nome, codigo: p.codigoInterno, marca: p.marca, unidade: p.unidade,
  quantidade: UMA_UNIDADE, unitario: p.preco ?? 0, desconto: null, custo: p.custo,
})

export const itemDoServico = (s: Servico): ItemOrcamento => ({
  id: novoId(), tipo: 'servico', catalogoId: s.id, descricao: s.nome, codigo: '', marca: '', unidade: 'sv',
  quantidade: UMA_UNIDADE, unitario: s.preco ?? 0, desconto: null, custo: null,
})

export const itemAvulso = (tipo: TipoCatalogo, descricao = ''): ItemOrcamento => ({
  id: novoId(), tipo, catalogoId: '', descricao: descricao.trim(), codigo: '', marca: '', unidade: tipo === 'peca' ? 'un' : 'sv',
  quantidade: UMA_UNIDADE, unitario: 0, desconto: null, custo: null,
})

type TipoNaTela = 'nenhum' | Desconto['tipo']

/** Percentual ou valor em reais, com aviso quando passa do disponível. */
export function CampoDesconto({ desconto, base, aoMudar, rotulo }: { desconto: Desconto | null; base: number; aoMudar: (d: Desconto | null) => void; rotulo: string }) {
  const tipo: TipoNaTela = desconto?.tipo ?? 'nenhum'
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-suave">{rotulo}</p>
      <Segmentos
        rotulo={rotulo}
        valor={tipo}
        aoMudar={(t) => aoMudar(t === 'nenhum' ? null : t === tipo ? desconto : { tipo: t, quantia: 0 })}
        opcoes={[
          { valor: 'nenhum', nome: 'Sem' },
          { valor: 'percentual', nome: '%' },
          { valor: 'valor', nome: 'R$' },
        ]}
      />
      {desconto && (
        <div className="mt-2.5">
          {desconto.tipo === 'percentual' ? (
            <CampoDecimal key="p" semRotulo rotulo={`${rotulo} em percentual`} casas={2} sufixo="%" valor={desconto.quantia || null} aoMudar={(q) => aoMudar({ ...desconto, quantia: q ?? 0 })} erro={avisoDeDesconto(base, desconto)} placeholder="0" />
          ) : (
            <CampoDinheiro key="v" semRotulo rotulo={`${rotulo} em reais`} valor={desconto.quantia || null} aoMudar={(q) => aoMudar({ ...desconto, quantia: q ?? 0 })} erro={avisoDeDesconto(base, desconto)} />
          )}
        </div>
      )}
    </div>
  )
}

/** Desconto digitado acima do disponível é gravado no limite, nunca acima dele. */
export function ajustarDesconto<T extends Desconto>(d: T | null, base: number): T | null {
  if (!d || d.quantia <= 0) return null
  return { ...d, quantia: Math.min(d.quantia, d.tipo === 'percentual' ? CEM_POR_CENTO : Math.max(base, 0)) }
}

interface Props {
  inicial: ItemOrcamento
  novo: boolean
  origem?: Peca | Servico
  aoConfirmar: (item: ItemOrcamento, salvarPreco: boolean) => void
  aoRemover?: () => void
  aoFechar: () => void
}

export function FolhaItem({ inicial, novo, origem, aoConfirmar, aoRemover, aoFechar }: Props) {
  const { precos } = useDados().config
  const [item, setItem] = useState(inicial)
  const [preco, setPreco] = useState<number | null>(novo && !inicial.unitario && (!origem || origem.preco === null) ? null : inicial.unitario)
  const [salvarPreco, setSalvarPreco] = useState(Boolean(origem) && origem!.preco === null)
  const [detalhes, setDetalhes] = useState(false)
  const [tentou, setTentou] = useState(false)
  const mudar = (parte: Partial<ItemOrcamento>) => setItem((x) => ({ ...x, ...parte }))
  const peca = item.tipo === 'peca'
  const linha = calcularLinha({ ...item, unitario: preco ?? 0 })
  const semNome = !item.descricao.trim()
  const semPreco = preco === null

  const minutos = origem && 'tempoMinutos' in origem ? origem.tempoMinutos : null
  let sugestao: { valor: number; explicacao: string } | null = null
  if (peca && item.custo && precos.margem !== null) {
    const valor = precoSugerido(item.custo, precos.margem, precos.modo)
    if (valor !== null) sugestao = { valor, explicacao: precos.modo === 'markup' ? `custo + ${formatarPercentual(precos.margem)}` : `margem de ${formatarPercentual(precos.margem)} na venda` }
  } else if (!peca && minutos && precos.horaTecnica) {
    sugestao = { valor: maoDeObraSugerida(minutos, precos.horaTecnica), explicacao: `${formatarDuracao(minutos)} de serviço` }
  }
  const margem = item.custo && preco ? margemPraticada(item.custo, preco, precos.modo) : null

  function concluir(fechar: () => void) {
    setTentou(true)
    if (semNome || semPreco) return irParaErro()
    aoConfirmar(
      { ...item, descricao: item.descricao.trim().replace(/\s+/g, ' '), codigo: item.codigo.trim(), marca: item.marca.trim(), unitario: preco, desconto: ajustarDesconto(item.desconto, linha.bruto) },
      Boolean(origem) && salvarPreco && preco !== origem!.preco,
    )
    fechar()
  }

  return (
    <Folha
      titulo={novo ? (peca ? 'Adicionar peça' : 'Adicionar serviço') : 'Editar item'}
      mudou={(preco ?? 0) !== inicial.unitario || JSON.stringify(item) !== JSON.stringify(inicial)}
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <>
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <span className="text-sm text-fraca">
              Total do item
              {linha.desconto > 0 && <span className="text-ok"> (desconto de {formatarMoeda(linha.desconto)})</span>}
            </span>
            <strong className="shrink-0 font-display text-lg tabular-nums" data-teste="total-item">
              {formatarMoeda(linha.total)}
            </strong>
          </div>
          <div className="flex gap-2.5">
            {aoRemover && (
              <Botao
                tom="perigo"
                aria-label="Remover item"
                className="px-4!"
                onClick={() => {
                  aoRemover()
                  fechar()
                }}
              >
                <Trash2 size={21} aria-hidden />
              </Botao>
            )}
            <Botao largo onClick={() => concluir(fechar)}>
              {novo ? 'Adicionar ao orçamento' : 'Salvar item'}
            </Botao>
          </div>
        </>
      )}
    >
      <div className="grid gap-4">
        <AreaTexto rotulo={peca ? 'Descrição da peça' : 'Descrição do serviço'} linhas={1} valor={item.descricao} aoMudar={(descricao) => mudar({ descricao: descricao.replace(/\n/g, ' ') })} erro={tentou && semNome && 'Informe a descrição.'} autoCapitalize="sentences" {...(novo && semNome && !inicial.descricao ? { 'data-foco': '' } : {})} />
        <div className={cx('grid gap-3', peca && 'grid-cols-[1fr_8.25rem]')}>
          <CampoQuantidade valor={item.quantidade} aoMudar={(quantidade) => mudar({ quantidade })} />
          {peca && <Selecao rotulo="Unidade" valor={item.unidade} aoMudar={(unidade) => mudar({ unidade })} opcoes={Object.entries(UNIDADES).filter(([u]) => u !== 'sv' && u !== 'h').map(([valor, nome]) => ({ valor, nome }))} />}
        </div>
        <div>
          <CampoDinheiro destaque rotulo={peca ? 'Preço unitário' : 'Valor da mão de obra'} valor={preco} aoMudar={setPreco} erro={tentou && semPreco && 'Informe o valor. Se for cortesia, digite 0.'} {...(novo && inicial.descricao && semPreco ? { 'data-foco': '' } : {})} />
          {sugestao && sugestao.valor !== preco && (
            <button type="button" onClick={() => setPreco(sugestao.valor)} className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-sm border border-destaque/40 bg-destaque/10 px-3 text-left text-sm text-destaque">
              <Sparkles size={17} className="shrink-0" aria-hidden />
              <span>
                Usar <strong className="numeros">{formatarMoeda(sugestao.valor)}</strong> ({sugestao.explicacao})
              </span>
            </button>
          )}
        </div>
        <CampoDesconto rotulo="Desconto neste item" desconto={item.desconto} base={linha.bruto} aoMudar={(desconto) => mudar({ desconto })} />
        {origem && preco !== null && preco !== origem.preco && <Chave titulo="Gravar este preço no catálogo" detalhe={origem.preco === null ? 'O item passa a entrar com este valor nos próximos orçamentos.' : `Hoje o catálogo tem ${formatarMoeda(origem.preco)}.`} ligada={salvarPreco} aoMudar={setSalvarPreco} />}
        <div className="border-t border-linha">
          <button type="button" aria-expanded={detalhes} onClick={() => setDetalhes(!detalhes)} className="flex min-h-13 w-full items-center gap-2 text-left text-sm font-semibold text-suave">
            <Lock size={16} aria-hidden />
            <span className="flex-1">{peca ? 'Código, marca e custo interno' : 'Custo interno'}</span>
            {margem !== null && <span className="font-medium text-fraca tabular-nums">{precos.modo === 'markup' ? 'Acréscimo' : 'Margem'} {formatarPercentual(margem, 1)}</span>}
            <ChevronDown size={19} className={cx('transition-transform', detalhes && 'rotate-180')} aria-hidden />
          </button>
          {detalhes && (
            <div className="grid gap-4 pt-1 pb-2">
              {peca && (
                <div className="grid grid-cols-2 gap-3">
                  <CampoTexto rotulo="Código" opcional valor={item.codigo} aoMudar={(codigo) => mudar({ codigo })} autoCapitalize="characters" autoCorrect="off" />
                  <CampoTexto rotulo="Marca" opcional valor={item.marca} aoMudar={(marca) => mudar({ marca })} autoCapitalize="words" autoCorrect="off" />
                </div>
              )}
              <CampoDinheiro rotulo="Custo unitário" opcional valor={item.custo} aoMudar={(custo) => mudar({ custo })} dica="Fica só no aplicativo. Nunca aparece no orçamento do cliente." />
            </div>
          )}
        </div>
      </div>
    </Folha>
  )
}
