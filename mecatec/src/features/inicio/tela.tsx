/** Tela inicial: novo orçamento, indicadores do mês, atalhos e orçamentos recentes. */
import { BadgeCheck, Car, ChevronLeft, ChevronRight, FileClock, FileText, Plus, Settings, ShieldAlert, Users, Wrench } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useCatalogo } from '@/app/catalogo'
import { useConsulta, useDados } from '@/app/dados'
import emblema from '@/assets/brand/emblema.webp'
import { ultimoBackup } from '@/data/backup'
import { banco } from '@/data/banco'
import { formatarMoeda, formatarMoedaCurta, formatarPercentual, proporcao } from '@/domain/dinheiro'
import { calcularIndicadores } from '@/domain/orcamento'
import { formatarMes, hoje, somarMeses } from '@/domain/validacao'
import { BotaoIcone, BotaoLink, cx, Lista, Secao, Selo, Vazio } from '@/ui/base'
import { caminhoDeEngrenagem } from '@/ui/engrenagem'
import { IconeCategoria } from '@/ui/icones'
import { BarraDeAbas } from '@/ui/layout'
import { BotaoHex } from '@/ui/placaHex'
import { LinhaOrcamento } from '../orcamentos/comum'

const ENGRENAGENS = [
  { d: caminhoDeEngrenagem(18, 10.6, 9.2, 6.6), classe: '-top-16 -right-20 size-64 [--giro:-34deg]' },
  { d: caminhoDeEngrenagem(12, 10.8, 8.7, 5), classe: 'top-24 -left-14 size-36 [--giro:51deg]' },
]

function Capa() {
  return (
    <div className="relative -mx-4 overflow-hidden px-4 pt-[calc(var(--seguro-topo)+0.5rem)] pb-5">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(90%_75%_at_50%_38%,color-mix(in_srgb,var(--destaque-escuro)_85%,transparent),transparent)]" aria-hidden />
      {ENGRENAGENS.map((e) => (
        <svg key={e.classe} viewBox="0 0 24 24" className={cx('assenta absolute -z-10 text-suave/12', e.classe)} fill="none" stroke="currentColor" strokeWidth={0.16} aria-hidden>
          <path d={e.d} />
        </svg>
      ))}
      <div className="flex justify-end">
        <Link to="/configuracoes" aria-label="Configurações" className="-mr-2 grid size-12 place-items-center rounded-md text-suave active:bg-chapa3">
          <Settings size={24} strokeWidth={1.8} aria-hidden />
        </Link>
      </div>
      <h1 className="-mt-7">
        <img src={emblema} alt="MECATEC Gustavo Cardoso" width={897} height={486} className="mx-auto h-auto w-[min(66vw,290px)]" />
      </h1>
    </div>
  )
}

const TIQUES = 40

/** Conta-giros digital: quanto do valor orçado no mês já foi aprovado. */
function ContaGiros({ parte, texto }: { parte: number; texto: string }) {
  const acesos = parte > 0 ? Math.max(1, Math.round((Math.min(parte, 10_000) / 10_000) * TIQUES)) : 0
  return (
    <div role="meter" aria-label="Parte aprovada do valor orçado" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(parte / 100)} aria-valuetext={texto} className="flex h-9 items-end gap-[3px]">
      {Array.from({ length: TIQUES }, (_, i) => (
        <span
          key={i}
          className={cx('min-w-0 flex-1 rounded-[1px]', i < acesos ? 'risca-tique bg-(--destaque-puro)' : 'bg-[color-mix(in_srgb,var(--destaque-puro)_20%,#11161e)]')}
          style={{ height: `${34 + (i / (TIQUES - 1)) ** 1.5 * 66}%`, animationDelay: `${i * 12}ms` }}
        />
      ))}
    </div>
  )
}

function Mostrador({ nome, valor, para, icone }: { nome: string; valor: number; para: string; icone: ReactNode }) {
  return (
    <Link to={para} className="flex flex-col gap-1 rounded-md px-1 py-2 active:bg-chapa3">
      <span className="font-display text-2xl leading-none font-bold">{valor}</span>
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
    <section aria-label="Indicadores do mês" className="chapa px-4 pt-1.5 pb-2.5">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold text-suave first-letter:uppercase">{formatarMes(mes)}</h2>
        <div className="-mr-3 flex">
          <BotaoIcone icone={ChevronLeft} rotulo="Mês anterior" tamanho={21} onClick={() => setMes(somarMeses(mes, -1))} />
          <BotaoIcone icone={ChevronRight} rotulo="Próximo mês" tamanho={21} disabled={mes >= atual} onClick={() => setMes(somarMeses(mes, 1))} />
        </div>
      </div>
      <p className="text-sm text-fraca">Valor total orçado</p>
      <p className={cx('font-display leading-tight font-bold', !doMes && 'invisible', orcado.length > 14 ? 'text-[1.9rem]' : 'text-[clamp(2.25rem,11.5vw,3.1rem)]')} data-teste="valor-orcado">
        {orcado}
      </p>
      <div className="mt-2">
        <ContaGiros parte={parte} texto={`${formatarPercentual(parte, 0)} aprovado`} />
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <p className="text-sm text-fraca">
          Valor total aprovado <strong className="ml-1 text-base text-tinta" data-teste="valor-aprovado">{n.valorAprovado >= 100_000_000 ? formatarMoedaCurta(n.valorAprovado) : formatarMoeda(n.valorAprovado)}</strong>
        </p>
        <span className="font-semibold">{formatarPercentual(parte, 0)}</span>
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
        <BotaoHex icone={Plus} onClick={novo} className="surge">
          NOVO ORÇAMENTO
        </BotaoHex>
        <LembreteDeBackup />
        <div className="mt-5">
          <PainelDoMes />
        </div>
        <nav aria-label="Atalhos" className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <Atalho para="/clientes" icone={<Users size={23} aria-hidden />} nome="Clientes" detalhe={contar(clientes.length, 'cadastrado', 'cadastrados')} />
          <Atalho para="/veiculos" icone={<Car size={23} aria-hidden />} nome="Veículos" detalhe={contar(veiculos.length, 'cadastrado', 'cadastrados')} />
          <Atalho para="/catalogo" icone={<IconeCategoria nome="peca" tamanho={23} />} nome="Catálogo de peças" detalhe={catalogo ? contar(catalogo.peca.length, 'item', 'itens') : ''} />
          <Atalho para="/catalogo?tipo=servico" icone={<Wrench size={22} aria-hidden />} nome="Catálogo de serviços" detalhe={catalogo ? contar(catalogo.servico.length, 'item', 'itens') : ''} />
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
