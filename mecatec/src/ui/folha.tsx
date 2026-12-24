/** Folha inferior no estilo do iOS, sobre o elemento nativo <dialog>. */
import { X } from 'lucide-react'
import { type PointerEvent, type ReactNode, useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
import { Botao, BotaoIcone, cx } from './base'

interface PropsFolha {
  titulo: ReactNode
  aoFechar: () => void
  /** Recebe a função que fecha a folha com animação. */
  children: ReactNode | ((fechar: () => void) => ReactNode)
  rodape?: ReactNode | ((fechar: () => void) => ReactNode)
  /** Ocupa a altura toda desde o início; útil em buscas, para a lista não pular. */
  alta?: boolean
  /** Há algo digitado e não salvo: fechar pede confirmação. */
  mudou?: boolean
}

export function Folha({ titulo, aoFechar, children, rodape, alta, mudou = false }: PropsFolha) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const cabecalho = useRef<HTMLHeadingElement>(null)
  const [saindo, setSaindo] = useState(false)
  const [descartar, setDescartar] = useState(false)
  const arraste = useRef<{ y: number; em: number } | null>(null)
  const id = useId()
  const fechar = useCallback(() => setSaindo(true), [])
  const desistir = () => (mudou ? setDescartar(true) : fechar())

  useLayoutEffect(() => {
    const d = dialogo.current!
    d.showModal()
    // Sem isto o navegador foca o primeiro campo e o teclado cobre a folha ao abrir.
    if (!d.querySelector('[data-foco]')) cabecalho.current?.focus({ preventScroll: true })
    else d.querySelector<HTMLElement>('[data-foco]')!.focus({ preventScroll: true })
    return () => d.close()
  }, [])

  const mover = (y: number) => dialogo.current!.style.setProperty('translate', y ? `0 ${y}px` : '')
  const comecar = (e: PointerEvent) => {
    if ((e.target as Element).closest('button')) return
    arraste.current = { y: e.clientY, em: e.timeStamp }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const arrastar = (e: PointerEvent) => {
    if (arraste.current) mover(Math.max(0, e.clientY - arraste.current.y))
  }
  const soltar = (e: PointerEvent) => {
    if (!arraste.current) return
    const delta = e.clientY - arraste.current.y
    const velocidade = delta / Math.max(1, e.timeStamp - arraste.current.em)
    arraste.current = null
    const puxou = delta > 140 || (delta > 40 && velocidade > 0.6)
    if (!puxou || mudou) mover(0)
    if (puxou) desistir()
  }

  const montar = (parte: PropsFolha['children']) => (typeof parte === 'function' ? parte(fechar) : parte)

  return (
    <dialog
      ref={dialogo}
      className={cx('folha', saindo && 'saindo', alta && 'h-[calc(var(--altura-visivel)-var(--seguro-topo)-10px)]')}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        desistir()
      }}
      onClick={(e) => e.target === dialogo.current && desistir()}
      onAnimationEnd={(e) => saindo && e.target === dialogo.current && aoFechar()}
    >
      <div className="shrink-0 cursor-grab touch-none pt-2.5 select-none" onPointerDown={comecar} onPointerMove={arrastar} onPointerUp={soltar} onPointerCancel={soltar}>
        <span className="mx-auto block h-1 w-10 rounded-full bg-linha2" aria-hidden />
        <div className="flex items-center gap-2 py-1 pr-2 pl-5">
          <h2 ref={cabecalho} id={id} tabIndex={-1} className="min-w-0 flex-1 font-display text-lg font-semibold break-words outline-none">
            {titulo}
          </h2>
          <BotaoIcone icone={X} rotulo="Fechar" onClick={desistir} />
        </div>
      </div>
      {/* flex-auto, e não flex-1: com base zero, o Safari achata o conteúdo da folha. */}
      <div className={cx('min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 pt-1', rodape ? 'pb-5' : 'pb-[max(1.5rem,var(--seguro-base))]')}>{montar(children)}</div>
      {(rodape || descartar) && (
        <div className="shrink-0 border-t border-linha bg-chapa px-5 pt-3 pb-[max(0.75rem,var(--folga-base))]">
          {descartar ? (
            <div role="alertdialog" aria-label="Descartar alterações" className="entra">
              <p className="mb-3 text-center font-semibold">Sair sem salvar o que foi digitado?</p>
              <div className="grid grid-cols-2 gap-2.5">
                <Botao tom="perigo" onClick={fechar}>
                  Descartar
                </Botao>
                <Botao onClick={() => setDescartar(false)}>Continuar</Botao>
              </div>
            </div>
          ) : (
            montar(rodape)
          )}
        </div>
      )}
    </dialog>
  )
}
