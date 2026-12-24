/** Tela inicial: novo orçamento, indicadores do mês, atalhos e orçamentos recentes. */
import { BadgeCheck, Car, ChevronLeft, ChevronRight, FileClock, FileText, Plus, Settings, ShieldAlert, Users } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCatalogo } from '@/app/catalogo'
import { useConsulta, useDados } from '@/app/dados'
import logotipo from '@/assets/brand/principal-assinatura-metalico.svg'
import { ultimoBackup } from '@/data/backup'
import { banco } from '@/data/banco'
import { formatarMoeda, formatarMoedaCurta, formatarPercentual, proporcao } from '@/domain/dinheiro'
import { calcularIndicadores } from '@/domain/orcamento'
import { formatarMes, hoje, somarMeses } from '@/domain/validacao'
import { BotaoIcone, BotaoLink, cx, Lista, Secao, Selo, Vazio } from '@/ui/base'
import { IconeCategoria } from '@/ui/icones'
import { BarraDeAbas } from '@/ui/layout'
import { MarcaDagua } from '@/ui/marca'
import { BotaoMarca } from '@/ui/botaoMarca'
import { LinhaOrcamento } from '../orcamentos/comum'

/** Abertura da tela inicial. O manual pede área livre em volta do logotipo: o fundo fica preto, sem grafismo. */
function Capa() {
  return (
    <div className="pt-[calc(var(--seguro-topo)+0.5rem)] pb-6">
      <div className="flex justify-end">
        <Link to="/configuracoes" aria-label="Configurações" className="-mr-2 grid size-12 place-items-center rounded-md text-suave active:bg-chapa3">
          <Settings size={24} strokeWidth={1.8} aria-hidden />
        </Link>
      </div>
      <h1 className="-mt-4">
        <img src={logotipo} alt="MECATEC Gustavo Cardoso" width={926} height={398} className="mx-auto h-auto w-[min(76vw,310px)]" />
      </h1>
    </div>
  )
}

const TRACOS = 51

/** Régua técnica da marca: quanto do valor orçado no mês já foi aprovado. O traço dourado marca o ponto. */
function Regua({ parte, texto }: { parte: number; texto: string }) {
  const ponto = Math.round((Math.min(parte, 10_000) / 10_000) * (TRACOS - 1))
  return (
    <div role="meter" aria-label="Parte aprovada do valor orçado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(parte / 100)} aria-valuetext={texto} className="flex h-8 items-end justify-between">
      {Array.from({ length: TRACOS }, (_, i) => (
        <span
          key={i}
          className={cx('risca-tique', i === ponto && parte > 0 ? 'w-[3px] bg-(--destaque-puro)' : cx('w-[2px]', i < ponto ? 'bg-suave' : 'bg-linha2/70'))}
          style={{ height: i === ponto && parte > 0 ? '100%' : i % 10 === 0 ? '78%' : i % 5 === 0 ? '58%' : '38%', animationDelay: `${i * 8}ms` }}
        />
      ))}
    </div>
  )
}

function Mostrador({ nome, valor, para, icone }: { nome: string; valor: number; para: string; icone: ReactNode }) {
  return (
    <Link to={para} className="flex flex-col gap-1 rounded-md px-1 py-2 active:bg-chapa3">
      <span className="font-display text-2xl leading-none font-semibold">{valor}</span>
      <span className="flex items-center gap-1 text-xs text-fraca">
        {icone}
        {nome}
      </span>
    </Link>
  )
}

function PainelDoMes() {
  const atual = hoje().slice(0, 7)
  const [mes, setMes] = useState(atual)
  const doMes = useConsulta(`mes:${mes}`, () => banco.orcamentos.where('data').startsWith(mes).toArray())
  const n = calcularIndicadores(doMes ?? [], mes)
  const parte = proporcao(n.valorAprovado, n.valorOrcado) ?? 0
  const orcado = formatarMoeda(n.valorOrcado)
  return (
    <section aria-label="Indicadores do mês" className="chapa relative isolate overflow-hidden px-4 pt-1.5 pb-2.5">
      <MarcaDagua className="absolute -top-2 -right-12 -z-10 w-64 text-white/4" />
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-suave first-letter:uppercase">{formatarMes(mes)}</h2>
        <div className="-mr-3 flex">
          <BotaoIcone icone={ChevronLeft} rotulo="Mês anterior" tamanho={21} onClick={() => setMes(somarMeses(mes, -1))} />
          <BotaoIcone icone={ChevronRight} rotulo="Próximo mês" tamanho={21} disabled={mes >= atual} onClick={() => setMes(somarMeses(mes, 1))} />
        </div>
      </div>
      <p className="text-sm text-fraca">Valor total orçado</p>
      <p className={cx('-ml-0.5 font-display leading-tight font-light tracking-tight', !doMes && 'invisible', orcado.length > 14 ? 'text-[min(1.9rem,8vw)]' : 'text-[clamp(2.1rem,11vw,3rem)]')} data-teste="valor-orcado">
        {orcado}
      </p>
      <div className="mt-2">
        <Regua parte={parte} texto={`${formatarPercentual(parte, 0)} aprovado`} />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <p className="text-sm text-fraca">
          Valor total aprovado <strong className="numeros ml-1 text-base text-tinta" data-teste="valor-aprovado">{n.valorAprovado >= 100_000_000 ? formatarMoedaCurta(n.valorAprovado) : formatarMoeda(n.valorAprovado)}</strong>
        </p>
        <span className="numeros font-semibold text-destaque">{formatarPercentual(parte, 0)}</span>
      </div>
      <div className="mt-2.5 grid grid-cols-3 gap-2 border-t border-linha pt-1.5">
        <Mostrador nome="Realizados" valor={n.realizados} para="/orcamentos" icone={<FileText size={14} aria-hidden />} />
        <Mostrador nome="Aprovados" valor={n.aprovados} para="/orcamentos?situacao=aprovados" icone={<BadgeCheck size={14} className="text-ok" aria-hidden />} />
        <Mostrador nome="Pendentes" valor={n.pendentes} para="/orcamentos?situacao=pendentes" icone={<FileClock size={14} className="text-alerta" aria-hidden />} />
      </div>
    </section>
  )
}

function Atalho({ para, icone, nome, detalhe }: { para: string; icone: ReactNode; nome: string; detalhe: string }) {
  return (
    <Link to={para} className="chapa flex min-h-19 items-center gap-3 px-3 py-2.5 active:bg-chapa3 max-[359px]:flex-col max-[359px]:items-start max-[359px]:gap-2">
      <Selo>{icone}</Selo>
      <span className="min-w-0">
        <span className="block text-sm leading-tight font-semibold">{nome}</span>
        <span className="mt-0.5 block text-xs text-fraca">{detalhe}</span>
      </span>
    </Link>
  )
}

const contar = (n: number, um: string, varios: string) => (n === 1 ? `1 ${um}` : `${n.toLocaleString('pt-BR')} ${varios}`)
const DIAS_SEM_BACKUP = 7

/** Os dados só existem no aparelho: lembra do backup quando já há o que perder. */
function LembreteDeBackup() {
  const estado = useConsulta('lembrete', async () => {
    const reais = await banco.orcamentos.filter((o) => !o.demonstracao).count()
    return { reais, ultimo: await ultimoBackup() }
  })
  if (!estado || estado.reais < 3) return null
  const dias = estado.ultimo ? Math.floor((Date.now() - Date.parse(estado.ultimo)) / 86_400_000) : null
  if (dias !== null && dias < DIAS_SEM_BACKUP) return null
  return (
    <div className="mt-4 flex items-center gap-3 rounded-md border border-alerta/40 bg-alerta/10 py-2 pr-2 pl-3.5">
      <ShieldAlert size={22} className="shrink-0 text-alerta" aria-hidden />
      <p className="min-w-0 flex-1 text-sm text-suave">{dias === null ? 'Seus dados ainda não têm cópia de segurança.' : `Última cópia de segurança há ${dias} dias.`}</p>
      <BotaoLink to="/configuracoes/backup" tom="texto" tamanho="p">
        Fazer cópia
      </BotaoLink>
    </div>
  )
}

export function TelaInicio() {
  const { clientes, veiculos } = useDados()
  const catalogo = useCatalogo()
  const navegar = useNavigate()
  const recentes = useConsulta('recentes', () => banco.orcamentos.orderBy('atualizadoEm').reverse().limit(5).toArray())
  const total = useConsulta('total-orcamentos', () => banco.orcamentos.count())
  const novo = () => navegar('/orcamentos/novo/editar')

  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl">
      <main className="px-4 pb-[calc(7rem+var(--seguro-base))]">
        <Capa />
        <BotaoMarca icone={Plus} onClick={novo} className="surge">
          NOVO ORÇAMENTO
        </BotaoMarca>
        <LembreteDeBackup />
        <div className="mt-5">
          <PainelDoMes />
        </div>
        <nav aria-label="Atalhos" className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Atalho para="/clientes" icone={<Users size={23} aria-hidden />} nome="Clientes" detalhe={contar(clientes.length, 'cadastrado', 'cadastrados')} />
          <Atalho para="/veiculos" icone={<Car size={23} aria-hidden />} nome="Veículos" detalhe={contar(veiculos.length, 'cadastrado', 'cadastrados')} />
          <Atalho para="/catalogo" icone={<IconeCategoria nome="peca" />} nome="Catálogo de peças" detalhe={catalogo ? contar(catalogo.peca.length, 'item', 'itens') : ''} />
          <Atalho para="/catalogo?tipo=servico" icone={<IconeCategoria nome="servico" />} nome="Catálogo de serviços" detalhe={catalogo ? contar(catalogo.servico.length, 'item', 'itens') : ''} />
          <Atalho para="/orcamentos" icone={<FileText size={23} aria-hidden />} nome="Histórico" detalhe={total === undefined ? '' : contar(total, 'orçamento', 'orçamentos')} />
          <Atalho para="/configuracoes" icone={<Settings size={23} aria-hidden />} nome="Configurações" detalhe="Empresa e backup" />
        </nav>
        <Secao titulo="Orçamentos recentes" acao={<BotaoLink to="/orcamentos" tom="texto" tamanho="p">Ver todos</BotaoLink>}>
          {recentes?.length ? (
            <Lista>
              {recentes.map((o) => (
                <LinhaOrcamento key={o.id} orcamento={o} />
              ))}
            </Lista>
          ) : (
            recentes && (
              <Vazio icone={<FileText size={38} aria-hidden />} titulo="Nenhum orçamento ainda">
                Toque em NOVO ORÇAMENTO: escolha o cliente, o veículo e os itens. O total é calculado sozinho.
              </Vazio>
            )
          )}
        </Secao>
      </main>
      <BarraDeAbas />
    </div>
  )
}
