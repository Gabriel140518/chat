/** Botão principal: prata da marca, com a faceta grafite e o fio dourado. */
import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx, Girando } from './base'

interface PropsMarca extends ButtonHTMLAttributes<HTMLButtonElement> {
  icone: LucideIcon
  detalhe?: ReactNode
  ocupado?: boolean
  baixo?: boolean
}

/** Textos longos encolhem com a largura da tela, para caber em uma linha. */
const ehLongo = (texto: ReactNode) => typeof texto === 'string' && texto.length > 20

export function BotaoMarca({ icone: Icone, detalhe, ocupado, baixo, children, className, disabled, ...props }: PropsMarca) {
  return (
    <button type="button" disabled={disabled || ocupado} aria-busy={ocupado || undefined} className={cx('botao-marca metal flex w-full items-center pr-4 text-left disabled:opacity-60', baixo && '[--alto:3.75rem] [--faceta:4.25rem]', className)} {...props}>
      <span className={cx('absolute left-0 grid place-items-center text-prata', baixo ? 'w-14' : 'w-17')}>{ocupado ? <Girando tamanho={24} /> : <Icone size={baixo ? 24 : 28} strokeWidth={2} aria-hidden />}</span>
      <span className="min-w-0">
        <span className={cx('block font-display leading-tight font-semibold', ehLongo(children) ? 'text-[min(1rem,3.7vw)]' : baixo ? 'text-[min(1.0625rem,4.4vw)]' : 'text-[min(1.1875rem,4.9vw)]')}>{children}</span>
        {detalhe && <span className="mt-0.5 block text-xs font-medium text-[#30343b]">{detalhe}</span>}
      </span>
    </button>
  )
}
