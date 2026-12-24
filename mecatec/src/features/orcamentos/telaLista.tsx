/** Histórico de orçamentos com busca e filtro por situação. */
import { FileText, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useBuscaLembrada, useConsulta } from '@/app/dados'
import { banco } from '@/data/banco'
import { normalizar } from '@/domain/busca'
import { formatarMoeda } from '@/domain/dinheiro'
import { formatarNumero, nomeDoVeiculo, ORDEM_STATUS, STATUS } from '@/domain/orcamento'
import type { Orcamento, StatusOrcamento } from '@/domain/tipos'
import { formatarPlaca, normalizarPlaca, somenteDigitos } from '@/domain/validacao'
import { Botao, BotaoIcone, Vazio } from '@/ui/base'
import { Busca, Filtros } from '@/ui/campos'
import { Pagina } from '@/ui/layout'
import { ListaProgressiva } from '../clientes/telas'
import { LinhaOrcamento } from './comum'

/** Conjuntos usados pelos indicadores da tela inicial. */
const GRUPOS = {
  pendentes: { nome: 'Pendentes', situacoes: ['enviado', 'aguardando'] },
  aprovados: { nome: 'Aprovados e concluídos', situacoes: ['aprovado', 'concluido'] },
} satisfies Record<string, { nome: string; situacoes: StatusOrcamento[] }>

type Grupo = keyof typeof GRUPOS
type Filtro = StatusOrcamento | Grupo | 'todos'

const passa = (s: StatusOrcamento, filtro: Filtro) => filtro === 'todos' || s === filtro || (filtro in GRUPOS && (GRUPOS[filtro as Grupo].situacoes as StatusOrcamento[]).includes(s))

function combina(o: Orcamento, consulta: string): boolean {
  const termos = normalizar(consulta).split(' ').filter(Boolean)
  const placa = normalizarPlaca(consulta)
  if (placa.length >= 3 && o.veiculo?.placa.startsWith(placa)) return true
  const digitos = somenteDigitos(consulta)
  if (digitos.length >= 4 && o.cliente && somenteDigitos(o.cliente.telefone + o.cliente.whatsapp).includes(digitos)) return true
  const texto = normalizar([formatarNumero(o.numero, o.demonstracao), o.cliente?.nome, o.veiculo && nomeDoVeiculo(o.veiculo), o.veiculo && formatarPlaca(o.veiculo.placa), ...o.itens.map((i) => i.descricao)].filter(Boolean).join(' '))
  return termos.every((t) => texto.includes(t))
}

export function TelaOrcamentos() {
  const [parametros, setParametros] = useSearchParams()
  const filtro = (parametros.get('situacao') ?? 'todos') as Filtro
  const [busca, setBusca] = useBuscaLembrada('orcamentos')
  const navegar = useNavigate()
  const todos = useConsulta('orcamentos', () => banco.orcamentos.toArray().then((l) => l.sort((a, b) => b.numero - a.numero || b.criadoEm.localeCompare(a.criadoEm))))
  const totais = useMemo(() => {
    const t = new Map<StatusOrcamento, number>()
    for (const o of todos ?? []) t.set(o.status, (t.get(o.status) ?? 0) + 1)
    return t
  }, [todos])
  const achados = useMemo(() => (todos ?? []).filter((o) => passa(o.status, filtro) && (!busca.trim() || combina(o, busca))), [todos, filtro, busca])
  const soma = achados.reduce((s, o) => s + (o.demonstracao || o.status === 'cancelado' ? 0 : o.total), 0)
  // O exemplo de demonstração aparece na lista, mas não entra na conta.
  const reais = achados.filter((o) => !o.demonstracao).length
  const novo = () => navegar('/orcamentos/novo/editar')

  return (
    <Pagina
      titulo="Orçamentos"
      acao={<BotaoIcone icone={Plus} rotulo="Novo orçamento" tamanho={26} className="text-destaque" onClick={novo} />}
      fixo={
        <>
          <Busca valor={busca} aoMudar={setBusca} rotulo="Buscar orçamento" exemplo="Número, cliente, placa ou item" />
          <div className="mt-2">
            <Filtros
              rotulo="Situação"
              valor={filtro}
              aoMudar={(s) => setParametros(s === 'todos' ? {} : { situacao: s }, { replace: true })}
              opcoes={[
                { valor: 'todos', nome: 'Todos', total: todos?.length },
                ...(Object.keys(GRUPOS) as Grupo[]).filter((g) => g === filtro).map((g) => ({ valor: g, nome: GRUPOS[g].nome, total: (todos ?? []).filter((o) => passa(o.status, g)).length })),
                ...ORDEM_STATUS.filter((s) => totais.get(s) || s === filtro).map((s) => ({ valor: s, nome: STATUS[s].nome, total: totais.get(s) ?? 0 })),
              ]}
            />
          </div>
        </>
      }
    >
      {todos &&
        (achados.length ? (
          <>
            <p className="mb-2.5 text-sm text-fraca">
              {reais} {reais === 1 ? 'orçamento' : 'orçamentos'}
              {soma > 0 && <>, somando <strong className="numeros text-suave">{formatarMoeda(soma)}</strong></>}
              {achados.length > reais && ' · mais o exemplo de demonstração'}
            </p>
            <ListaProgressiva itens={achados}>{(o) => <LinhaOrcamento key={o.id} orcamento={o} />}</ListaProgressiva>
          </>
        ) : (
          <Vazio icone={<FileText size={38} aria-hidden />} titulo={busca ? `Nada encontrado para “${busca}”` : 'Nenhum orçamento aqui'} acao={!busca && <Botao icone={Plus} onClick={novo}>Novo orçamento</Botao>}>
            {busca ? 'Tente o número, o nome do cliente, a placa ou uma peça.' : undefined}
          </Vazio>
        ))}
    </Pagina>
  )
}
