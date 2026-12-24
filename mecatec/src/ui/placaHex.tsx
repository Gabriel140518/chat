/** Botão principal: a placa hexagonal do logotipo MECATEC. */
import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx, Girando } from './base'

interface PropsHex extends ButtonHTMLAttributes<HTMLButtonElement> {
  icone?: LucideIcon
  detalhe?: ReactNode
  ocupado?: boolean
  baixo?: boolean
}

/** Textos longos encolhem com a largura da tela, para caber em uma linha. */
const ehLongo = (texto: ReactNode) => typeof texto === 'string' && texto.length > 20

export function BotaoHex({ icone: Icone, detalhe, ocupado, baixo, children, className, disabled, ...props }: PropsHex) {
  return (
    <button type="button" disabled={disabled || ocupado} aria-busy={ocupado || undefined} className={cx('placa-hex w-full disabled:opacity-60', baixo ? 'min-h-15' : 'min-h-19', className)} {...props}>
      <span className="flex items-center gap-3 px-6">
        {ocupado ? <Girando tamanho={24} /> : Icone && <Icone size={baixo || ehLongo(children) ? 24 : 28} strokeWidth={2.4} aria-hidden />}
        <span className="text-left">
          <span className={cx('block font-display leading-tight font-bold tracking-wide', ehLongo(children) ? 'text-[min(1.125rem,3.7vw)]' : baixo ? 'text-[min(1.0625rem,4.6vw)]' : 'text-[min(1.25rem,5.1vw)]')}>{children}</span>
          {detalhe && <span className="mt-0.5 block text-xs font-medium text-white/80">{detalhe}</span>}
        </span>
      </span>
    </button>
  )
}
