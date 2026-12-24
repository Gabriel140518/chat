/** Campos de formulário pensados para o teclado do iPhone. */
import { Check, ChevronDown, Minus, Plus, Search, X } from 'lucide-react'
import { type ComponentProps, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { formatarQuantidade, formatarValor, lerDecimal, QUANTIDADE_MAXIMA, UMA_UNIDADE, VALOR_MAXIMO } from '@/domain/dinheiro'
import { BotaoIcone, cx } from './base'

interface PropsCampo {
  rotulo: string
  /** Mantém o rótulo só para leitores de tela. */
  semRotulo?: boolean
  dica?: ReactNode
  erro?: string | false | null
  opcional?: boolean
  className?: string
}

function Moldura({ id, rotulo, semRotulo, dica, erro, opcional, className, children }: PropsCampo & { id: string; children: ReactNode }) {
  return (
    <div className={cx('min-w-0', className)}>
      <label htmlFor={id} className={cx(semRotulo ? 'sr-only' : 'mb-1.5 block text-sm font-medium text-suave')}>
        {rotulo}
        {opcional && <span className="text-fraca"> (opcional)</span>}
      </label>
      {children}
      {(erro || dica) && (
        <p id={`${id}-nota`} className={cx('mt-1.5 text-xs', erro ? 'font-medium text-erro' : 'text-fraca')} role={erro ? 'alert' : undefined}>
          {erro || dica}
        </p>
      )}
    </div>
  )
}

/** Leva a tela até o primeiro campo com erro, na folha aberta ou na página. */
export function irParaErro() {
  requestAnimationFrame(() => {
    const raiz = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document
    raiz.querySelector('[aria-invalid="true"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}

/**
 * O iPhone posiciona o cursor depois do foco, então o ajuste se repete no quadro seguinte.
 * Se até lá a pessoa trocou de campo ou começou a digitar, não mexe: selecionar de novo
 * puxaria o foco, ou faria a segunda tecla apagar a primeira.
 */
function aoFocar(campo: HTMLInputElement, ajustar: (campo: HTMLInputElement) => void) {
  let digitou = false
  const marcar = () => (digitou = true)
  campo.addEventListener('input', marcar, { once: true })
  ajustar(campo)
  requestAnimationFrame(() => {
    campo.removeEventListener('input', marcar)
    if (!digitou && document.activeElement === campo) ajustar(campo)
  })
}
const selecionarTudo = (campo: HTMLInputElement) => campo.select()
/** O cursor sempre no fim: os números entram pela direita. */
const cursorNoFim = (campo: HTMLInputElement) => campo.setSelectionRange(campo.value.length, campo.value.length)

const acessivel = (id: string, { erro, dica }: Pick<PropsCampo, 'erro' | 'dica'>) => ({ id, 'aria-invalid': Boolean(erro) || undefined, 'aria-describedby': erro || dica ? `${id}-nota` : undefined })

type Nativo = Omit<ComponentProps<'input'>, 'value' | 'onChange'>

export function CampoTexto({ valor, aoMudar, sugestoes, fim, className, rotulo, semRotulo, dica, erro, opcional, ...props }: PropsCampo & Nativo & { valor: string; aoMudar: (v: string) => void; sugestoes?: readonly string[]; fim?: ReactNode }) {
  const id = useId()
  return (
    <Moldura {...{ id, rotulo, semRotulo, dica, erro, opcional, className }}>
      <div className="relative">
        <input className={cx('campo', fim ? 'pr-13' : '')} value={valor} onChange={(e) => aoMudar(e.target.value)} autoComplete="off" list={sugestoes?.length ? `${id}-lista` : undefined} {...acessivel(id, { erro, dica })} {...props} />
        {fim && <span className="absolute inset-y-0 right-0 grid w-13 place-items-center">{fim}</span>}
        {sugestoes && sugestoes.length > 0 && (
          <datalist id={`${id}-lista`}>
            {sugestoes.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        )}
      </div>
    </Moldura>
  )
}

export function AreaTexto({ valor, aoMudar, linhas = 3, className, rotulo, semRotulo, dica, erro, opcional, ...props }: PropsCampo & Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> & { valor: string; aoMudar: (v: string) => void; linhas?: number }) {
  const id = useId()
  return (
    <Moldura {...{ id, rotulo, semRotulo, dica, erro, opcional, className }}>
      <textarea className="campo block py-3 [field-sizing:content]" style={{ minHeight: `${linhas * 1.5 + 1.6}rem` }} value={valor} onChange={(e) => aoMudar(e.target.value)} {...acessivel(id, { erro, dica })} {...props} />
    </Moldura>
  )
}

export function Selecao({ valor, aoMudar, opcoes, vazio, className, rotulo, semRotulo, dica, erro, opcional }: PropsCampo & { valor: string; aoMudar: (v: string) => void; opcoes: readonly { valor: string; nome: string }[]; vazio?: string }) {
  const id = useId()
  return (
    <Moldura {...{ id, rotulo, semRotulo, dica, erro, opcional, className }}>
      <div className="relative">
        <select className="campo appearance-none truncate pr-11" value={valor} onChange={(e) => aoMudar(e.target.value)} {...acessivel(id, { erro, dica })}>
          {vazio !== undefined && <option value="">{vazio}</option>}
          {opcoes.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.nome}
            </option>
          ))}
        </select>
        <ChevronDown size={20} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-fraca" aria-hidden />
      </div>
    </Moldura>
  )
}

/**
 * Valor em reais. Digita-se só números, dos centavos para cima, como em maquininha de
 * cartão: 1 2 5 0 vira 12,50. Não há como errar vírgula.
 */
export function CampoDinheiro({ valor, aoMudar, className, rotulo, semRotulo, dica, erro, opcional, destaque, ...props }: PropsCampo & Nativo & { valor: number | null; aoMudar: (v: number | null) => void; destaque?: boolean }) {
  const id = useId()
  return (
    <Moldura {...{ id, rotulo, semRotulo, dica, erro, opcional, className }}>
      <div className="relative">
        <span className={cx('pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fraca', destaque && 'text-lg')} aria-hidden>
          R$
        </span>
        <input
          className={cx('campo numeros pl-11 text-right font-semibold', destaque && 'min-h-16! text-2xl!')}
          inputMode="numeric"
          placeholder="0,00"
          autoComplete="off"
          value={valor === null ? '' : formatarValor(valor)}
          onChange={(e) => {
            const digitos = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
            aoMudar(digitos ? Math.min(Number(digitos.slice(0, 9)), VALOR_MAXIMO) : null)
          }}
          onFocus={(e) => aoFocar(e.target, cursorNoFim)}
          {...acessivel(id, { erro, dica })}
          {...props}
        />
      </div>
    </Moldura>
  )
}

/** Número com casas decimais livres. O valor é inteiro na escala pedida (1000 = 1,000). */
export function CampoDecimal({ valor, aoMudar, casas, sufixo, maximo = QUANTIDADE_MAXIMA, className, rotulo, semRotulo, dica, erro, opcional, ...props }: PropsCampo & Nativo & { valor: number | null; aoMudar: (v: number | null) => void; casas: 2 | 3; sufixo?: string; maximo?: number }) {
  const id = useId()
  const escrever = (v: number | null) => (v === null ? '' : casas === 3 ? formatarQuantidade(v).replace(/\./g, '') : formatarQuantidade(v * 10).replace(/\./g, ''))
  const [texto, setTexto] = useState(() => escrever(valor))
  const emitido = useRef(valor)
  useEffect(() => {
    // Só reescreve quando a mudança veio de fora, para não brigar com quem está digitando.
    if (valor !== emitido.current) {
      emitido.current = valor
      setTexto(escrever(valor))
    }
  })
  return (
    <Moldura {...{ id, rotulo, semRotulo, dica, erro, opcional, className }}>
      <div className="relative">
        <input
          className={cx('campo numeros text-right font-semibold', sufixo && 'pr-10')}
          inputMode="decimal"
          autoComplete="off"
          value={texto}
          onChange={(e) => {
            const limpo = e.target.value.replace(/[^\d.,]/g, '')
            const lido = lerDecimal(limpo, casas)
            const novo = lido === null ? null : Math.min(lido, maximo)
            setTexto(limpo)
            emitido.current = novo
            aoMudar(novo)
          }}
          onBlur={() => setTexto(escrever(valor))}
          onFocus={(e) => aoFocar(e.target, selecionarTudo)}
          {...acessivel(id, { erro, dica })}
          {...props}
        />
        {sufixo && (
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-fraca" aria-hidden>
            {sufixo}
          </span>
        )}
      </div>
    </Moldura>
  )
}

export function CampoQuantidade({ valor, aoMudar, rotulo = 'Quantidade', semRotulo, unidade, compacto }: { valor: number; aoMudar: (v: number) => void; rotulo?: string; semRotulo?: boolean; unidade?: string; compacto?: boolean }) {
  const passo = (delta: number) => aoMudar(Math.max(delta < 0 && valor > UMA_UNIDADE ? UMA_UNIDADE : 1, Math.min(valor + delta, QUANTIDADE_MAXIMA)))
  return (
    <div>
      {!semRotulo && <p className="mb-1.5 text-sm font-medium text-suave">{rotulo}</p>}
      <div className={cx('flex items-center rounded-md border border-linha2 bg-poco', compacto ? 'h-12 w-37' : 'h-13')}>
        <BotaoIcone icone={Minus} rotulo="Diminuir quantidade" tamanho={20} className="size-11" disabled={valor <= UMA_UNIDADE} onClick={() => passo(-UMA_UNIDADE)} />
        <EntradaQuantidade valor={valor} aoMudar={aoMudar} rotulo={rotulo} unidade={compacto ? undefined : unidade} />
        <BotaoIcone icone={Plus} rotulo="Aumentar quantidade" tamanho={20} className="size-11" onClick={() => passo(UMA_UNIDADE)} />
      </div>
    </div>
  )
}

function EntradaQuantidade({ valor, aoMudar, rotulo, unidade }: { valor: number; aoMudar: (v: number) => void; rotulo: string; unidade?: string }) {
  const [texto, setTexto] = useState<string | null>(null)
  return (
    <span className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
      <input
        aria-label={rotulo}
        className={cx('numeros min-w-0 bg-transparent font-semibold outline-none', unidade ? 'w-14 text-right' : 'w-full text-center')}
        inputMode="decimal"
        autoComplete="off"
        value={texto ?? formatarQuantidade(valor)}
        onFocus={(e) => {
          setTexto(formatarQuantidade(valor).replace(/\./g, ''))
          aoFocar(e.target, selecionarTudo)
        }}
        onChange={(e) => {
          const limpo = e.target.value.replace(/[^\d.,]/g, '')
          setTexto(limpo)
          const lido = lerDecimal(limpo, 3)
          if (lido) aoMudar(Math.min(lido, QUANTIDADE_MAXIMA))
        }}
        onBlur={() => setTexto(null)}
      />
      {unidade && <span className="w-14 text-sm text-fraca">{unidade}</span>}
    </span>
  )
}

export function Busca({ valor, aoMudar, rotulo, exemplo, ...props }: Nativo & { valor: string; aoMudar: (v: string) => void; rotulo: string; exemplo?: string }) {
  const campo = useRef<HTMLInputElement>(null)
  return (
    <div className="relative" role="search">
      <Search size={21} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-fraca" aria-hidden />
      <input ref={campo} type="search" enterKeyHint="search" aria-label={rotulo} placeholder={exemplo ?? rotulo} className="campo pr-12 pl-11 text-ellipsis" autoComplete="off" autoCorrect="off" spellCheck={false} value={valor} onChange={(e) => aoMudar(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} {...props} />
      {valor && (
        <BotaoIcone
          icone={X}
          rotulo="Limpar busca"
          tamanho={20}
          className="absolute! top-0.5 right-0.5"
          onClick={() => {
            aoMudar('')
            campo.current?.focus()
          }}
        />
      )}
    </div>
  )
}

export function Segmentos<T extends string>({ valor, aoMudar, opcoes, rotulo, className }: { valor: T; aoMudar: (v: T) => void; opcoes: readonly { valor: T; nome: ReactNode }[]; rotulo: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={cx('flex rounded-md border border-linha bg-poco p-1', className)}>
      {opcoes.map((o) => (
        <button key={o.valor} type="button" role="radio" aria-checked={o.valor === valor} onClick={() => aoMudar(o.valor)} className={cx('min-h-11 flex-1 rounded-[9px] px-2 text-sm font-semibold transition', o.valor === valor ? 'bg-chapa3 text-tinta shadow-[inset_0_1px_0_rgb(255_255_255/.08),0_1px_4px_rgb(0_0_0/.5)]' : 'text-fraca')}>
          {o.nome}
        </button>
      ))}
    </div>
  )
}

export function Chave({ ligada, aoMudar, titulo, detalhe, disabled }: { ligada: boolean; aoMudar: (v: boolean) => void; titulo: ReactNode; detalhe?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} disabled={disabled} onClick={() => aoMudar(!ligada)} className="flex min-h-14 w-full items-center gap-4 py-2 text-left disabled:opacity-45">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{titulo}</span>
        {detalhe && <span className="mt-0.5 block text-sm text-fraca">{detalhe}</span>}
      </span>
      <span className={cx('relative h-8 w-13 shrink-0 rounded-full border transition', ligada ? 'border-transparent bg-destaque' : 'border-linha2 bg-chapa3')} aria-hidden>
        <span className={cx('absolute top-0.5 left-0.5 size-6.5 rounded-full shadow transition', ligada ? 'translate-x-5 bg-fundo' : 'bg-suave')} />
      </span>
    </button>
  )
}

export function Opcao({ marcada, aoTocar, titulo, detalhe, icone }: { marcada: boolean; aoTocar: () => void; titulo: ReactNode; detalhe?: ReactNode; icone?: ReactNode }) {
  return (
    <button type="button" role="radio" aria-checked={marcada} onClick={aoTocar} className={cx('flex min-h-15 w-full items-center gap-3.5 rounded-md border px-4 py-2.5 text-left transition', marcada ? 'border-destaque bg-destaque/10' : 'border-linha bg-chapa2')}>
      {icone}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{titulo}</span>
        {detalhe && <span className="mt-0.5 block text-sm text-fraca">{detalhe}</span>}
      </span>
      {marcada && <Check size={22} className="shrink-0 text-destaque" aria-hidden />}
    </button>
  )
}

/** Filtros em linha, com rolagem lateral. */
export function Filtros<T extends string>({ valor, aoMudar, opcoes, rotulo }: { valor: T; aoMudar: (v: T) => void; opcoes: readonly { valor: T; nome: string; total?: number }[]; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="rolagem-lateral gap-2 py-1">
      {opcoes.map((o) => (
        <button key={o.valor} type="button" role="radio" aria-checked={o.valor === valor} onClick={() => aoMudar(o.valor)} className={cx('min-h-11 shrink-0 rounded-sm border px-3.5 text-sm font-semibold whitespace-nowrap transition', o.valor === valor ? 'border-prata bg-prata text-fundo' : 'border-linha2 bg-chapa text-suave')}>
          {o.nome}
          {o.total !== undefined && <span className="ml-1.5 font-medium tabular-nums opacity-75">{o.total}</span>}
        </button>
      ))}
    </div>
  )
}
