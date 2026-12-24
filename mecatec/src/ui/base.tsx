/** Peças básicas da interface: botões, superfícies, etiquetas e listas. */
import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router'
import { formatarPlaca, tipoDePlaca } from '@/domain/validacao'
import { STATUS } from '@/domain/orcamento'
import type { StatusOrcamento } from '@/domain/tipos'

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')

type Tom = 'acao' | 'contorno' | 'suave' | 'perigo' | 'texto'

const TONS: Record<Tom, string> = {
  acao: 'bg-acao text-white shadow-[inset_0_1px_0_rgb(255_255_255/.22),0_8px_20px_-12px_var(--destaque-puro)] active:brightness-90',
  contorno: 'border border-linha2 bg-chapa2 text-tinta active:bg-chapa3',
  suave: 'bg-chapa3 text-tinta active:brightness-125',
  perigo: 'border border-erro/45 bg-erro/10 text-erro active:bg-erro/20',
  texto: 'text-destaque active:opacity-70',
}

const classesDoBotao = (tom: Tom, tamanho: 'm' | 'p', largo: boolean, extra?: string) =>
  cx(
    'inline-flex select-none items-center justify-center gap-2 rounded-md font-semibold transition disabled:pointer-events-none disabled:opacity-45',
    tamanho === 'm' ? 'min-h-13 px-5 text-base' : 'min-h-11 px-3.5 text-sm',
    largo && 'w-full',
    TONS[tom],
    extra,
  )

interface PropsBotao {
  tom?: Tom
  tamanho?: 'm' | 'p'
  largo?: boolean
  icone?: LucideIcon
  ocupado?: boolean
}

export function Botao({ tom = 'acao', tamanho = 'm', largo = false, icone: Icone, ocupado, className, children, disabled, ...props }: PropsBotao & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={classesDoBotao(tom, tamanho, largo, className)} disabled={disabled || ocupado} aria-busy={ocupado || undefined} {...props}>
      {ocupado ? <Girando /> : Icone && <Icone size={tamanho === 'm' ? 21 : 18} strokeWidth={2} aria-hidden />}
      {children}
    </button>
  )
}

export function BotaoLink({ tom = 'acao', tamanho = 'm', largo = false, icone: Icone, className, children, ...props }: Omit<PropsBotao, 'ocupado'> & ComponentProps<typeof Link>) {
  return (
    <Link className={classesDoBotao(tom, tamanho, largo, className)} {...props}>
      {Icone && <Icone size={tamanho === 'm' ? 21 : 18} strokeWidth={2} aria-hidden />}
      {children}
    </Link>
  )
}

/** Endereço externo (WhatsApp, telefone, e-mail) com aparência de botão. */
export function BotaoExterno({ tom = 'contorno', tamanho = 'p', largo = false, icone: Icone, className, children, ...props }: Omit<PropsBotao, 'ocupado'> & ComponentProps<'a'>) {
  return (
    <a className={classesDoBotao(tom, tamanho, largo, className)} target="_blank" rel="noreferrer" {...props}>
      {Icone && <Icone size={18} strokeWidth={2} aria-hidden />}
      {children}
    </a>
  )
}

export function BotaoIcone({ icone: Icone, rotulo, className, tamanho = 23, ...props }: { icone: LucideIcon; rotulo: string; tamanho?: number } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={rotulo} title={rotulo} className={cx('grid size-12 shrink-0 place-items-center rounded-md text-suave transition active:bg-chapa3 disabled:opacity-40', className)} {...props}>
      <Icone size={tamanho} strokeWidth={1.9} aria-hidden />
    </button>
  )
}

export const Girando = ({ tamanho = 20 }: { tamanho?: number }) => (
  <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} className="animate-[gira_.9s_linear_infinite]" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden>
    <path d="M12 3a9 9 0 1 0 9 9" />
  </svg>
)

export function Secao({ titulo, acao, children, className }: { titulo?: ReactNode; acao?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-7', className)}>
      {(titulo || acao) && (
        <div className="mb-2.5 flex min-h-11 items-center justify-between gap-3">
          {titulo && <h2 className="font-display text-base font-semibold">{titulo}</h2>}
          {acao}
        </div>
      )}
      {children}
    </section>
  )
}

/** Lista em uma única chapa, com divisórias. */
export const Lista = ({ children, className }: { children: ReactNode; className?: string }) => (
  <ul className={cx('chapa divide-y divide-linha overflow-hidden', className)}>{children}</ul>
)

interface PropsLinha {
  icone?: ReactNode
  titulo: ReactNode
  detalhe?: ReactNode
  fim?: ReactNode
  seta?: boolean
  para?: string
  aoTocar?: () => void
  selecionada?: boolean
}

export function Linha({ icone, titulo, detalhe, fim, seta, para, aoTocar, selecionada }: PropsLinha) {
  const conteudo = (
    <>
      {icone}
      <span className="min-w-0 flex-1 text-left">
        <span className="block font-semibold break-words">{titulo}</span>
        {detalhe && <span className="mt-0.5 block text-sm text-fraca">{detalhe}</span>}
      </span>
      {fim}
      {(seta ?? Boolean(para)) && <ChevronRight size={20} className="shrink-0 text-fraca" aria-hidden />}
    </>
  )
  const classes = cx('flex min-h-16 w-full items-center gap-3.5 px-4 py-3 transition', (para || aoTocar) && 'active:bg-chapa3', selecionada && 'bg-destaque/10')
  return (
    <li>
      {para ? (
        <Link to={para} className={classes}>
          {conteudo}
        </Link>
      ) : aoTocar ? (
        <button type="button" className={classes} onClick={aoTocar} aria-pressed={selecionada}>
          {conteudo}
        </button>
      ) : (
        <div className={classes}>{conteudo}</div>
      )}
    </li>
  )
}

/** Moldura chanfrada para ícones de categoria e atalhos. */
export const Selo = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cx('chanfro grid size-11 shrink-0 place-items-center bg-linear-to-b from-[color-mix(in_srgb,var(--destaque-acao)_46%,#0a0d12)] to-[color-mix(in_srgb,var(--destaque-escuro)_80%,#05070b)] text-destaque', className)}>{children}</span>
)

const CORES_STATUS = {
  neutro: 'border-linha2 bg-chapa3 text-suave',
  info: 'border-destaque/40 bg-destaque/12 text-destaque',
  alerta: 'border-alerta/40 bg-alerta/12 text-alerta',
  ok: 'border-ok/40 bg-ok/12 text-ok',
  erro: 'border-erro/40 bg-erro/12 text-erro',
}

export function EtiquetaStatus({ status, className }: { status: StatusOrcamento; className?: string }) {
  const { nome, tom } = STATUS[status]
  return <Etiqueta tom={tom} className={className}>{nome}</Etiqueta>
}

export const Etiqueta = ({ tom = 'neutro', children, className }: { tom?: keyof typeof CORES_STATUS; children: ReactNode; className?: string }) => (
  <span className={cx('inline-flex min-h-7 items-center gap-1.5 rounded-sm border px-2 text-xs font-semibold whitespace-nowrap', CORES_STATUS[tom], className)}>{children}</span>
)

/** Placa do veículo no padrão Mercosul ou no anterior. */
export function Placa({ texto, grande = false }: { texto: string; grande?: boolean }) {
  if (!texto) return null
  const anterior = tipoDePlaca(texto) === 'anterior'
  return (
    <span className={cx('inline-flex shrink-0 flex-col overflow-hidden rounded-[5px] border-[1.5px] border-black text-center font-display font-bold text-[#10151d] shadow-[0_0_0_1px_#56657a]', anterior ? 'bg-[#c9ced6]' : 'bg-white', grande ? 'min-w-32 text-lg' : 'min-w-21 text-[0.8125rem]')}>
      {!anterior && <span className={cx('w-full bg-[#17408f]', grande ? 'h-2.5' : 'h-1.5')} aria-hidden />}
      <span className={cx('leading-none', grande ? 'px-3 py-2' : 'px-1.5 py-1')}>{formatarPlaca(texto)}</span>
    </span>
  )
}

export function Vazio({ icone, titulo, children, acao }: { icone?: ReactNode; titulo: string; children?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="chapa grid justify-items-center gap-2 px-6 py-9 text-center">
      {icone && <span className="mb-1 text-fraca">{icone}</span>}
      <p className="font-semibold">{titulo}</p>
      {children && <p className="max-w-80 text-sm text-fraca">{children}</p>}
      {acao && <div className="mt-3">{acao}</div>}
    </div>
  )
}

export function Aviso({ tom = 'info', icone: Icone, children, acao }: { tom?: 'info' | 'alerta' | 'erro' | 'ok'; icone?: LucideIcon; children: ReactNode; acao?: ReactNode }) {
  return (
    <div className={cx('flex items-start gap-3 rounded-md border px-3.5 py-3 text-sm', CORES_STATUS[tom])} role={tom === 'erro' ? 'alert' : undefined}>
      {Icone && <Icone size={20} className="mt-px shrink-0" aria-hidden />}
      <div className="min-w-0 flex-1 text-suave">{children}</div>
      {acao}
    </div>
  )
}
