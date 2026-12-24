/** Imagens em tela cheia, com pinça e arraste para conferir cada valor. */
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import { type PointerEvent, useLayoutEffect, useRef, useState } from 'react'
import { BotaoIcone, cx } from './base'

interface Imagem {
  url: string
  largura: number
  altura: number
}

const MAXIMO = 5

export function Visualizador({ imagens, titulo, aoFechar }: { imagens: readonly Imagem[]; titulo: string; aoFechar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [indice, setIndice] = useState(0)
  useLayoutEffect(() => {
    const d = dialogo.current!
    d.showModal()
    return () => d.close()
  }, [])
  const imagem = imagens[indice]!
  return (
    <dialog
      ref={dialogo}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-[#05070b] p-0 text-tinta backdrop:bg-black"
    >
      <div className="flex h-full flex-col">
        <div className="z-10 flex items-center gap-1 border-b border-linha bg-fundo pt-(--seguro-topo) pr-2 pl-4">
          <p className="min-w-0 flex-1 truncate font-display font-semibold">{titulo}</p>
          {imagens.length > 1 && (
            <>
              <BotaoIcone icone={ChevronLeft} rotulo="Página anterior" disabled={!indice} onClick={() => setIndice(indice - 1)} />
              <span className="numeros text-sm">
                {indice + 1}/{imagens.length}
              </span>
              <BotaoIcone icone={ChevronRight} rotulo="Próxima página" disabled={indice === imagens.length - 1} onClick={() => setIndice(indice + 1)} />
            </>
          )}
          <BotaoIcone icone={X} rotulo="Fechar" onClick={aoFechar} />
        </div>
        <Ampliavel key={imagem.url} imagem={imagem} descricao={`${titulo}, página ${indice + 1}`} />
      </div>
    </dialog>
  )
}

function Ampliavel({ imagem, descricao }: { imagem: Imagem; descricao: string }) {
  const area = useRef<HTMLDivElement>(null)
  const alvo = useRef<HTMLImageElement>(null)
  const vista = useRef({ escala: 1, x: 0, y: 0, base: { l: 0, a: 0 } })
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  const pinca = useRef<{ distancia: number; escala: number } | null>(null)
  const toque = useRef({ em: 0, x: 0, y: 0 })
  const [ampliada, setAmpliada] = useState(false)

  const aplicar = (suave = false) => {
    const { current: v } = vista
    const r = area.current!.getBoundingClientRect()
    // A imagem nunca se solta da tela: ou cobre a área, ou fica centralizada nela.
    const prender = (pos: number, tamanho: number, espaco: number) => (tamanho <= espaco ? (espaco - tamanho) / 2 : Math.min(0, Math.max(espaco - tamanho, pos)))
    v.x = prender(v.x, v.base.l * v.escala, r.width)
    v.y = prender(v.y, v.base.a * v.escala, r.height)
    alvo.current!.style.transition = suave ? 'transform .25s cubic-bezier(.22,1,.36,1)' : ''
    alvo.current!.style.transform = `translate3d(${v.x}px,${v.y}px,0) scale(${v.escala})`
    setAmpliada(v.escala > 1.05)
  }

  useLayoutEffect(() => {
    const medir = () => {
      const r = area.current!.getBoundingClientRect()
      if (!r.width) return
      // Preenche a largura: é assim que a letra fica legível no iPhone.
      const l = Math.min(r.width, imagem.largura / 2)
      vista.current = { escala: 1, x: 0, y: 0, base: { l, a: (l * imagem.altura) / imagem.largura } }
      Object.assign(alvo.current!.style, { width: `${l}px`, height: `${vista.current.base.a}px` })
      aplicar()
    }
    // Observa a área, e não a janela: na montagem o diálogo ainda está fechado, sem tamanho.
    const observador = new ResizeObserver(medir)
    observador.observe(area.current!)
    return () => observador.disconnect()
  }, [imagem])

  const ampliarEm = (escala: number, cx: number, cy: number, suave = false) => {
    const { current: v } = vista
    const nova = Math.min(MAXIMO, Math.max(1, escala))
    const r = area.current!.getBoundingClientRect()
    const [px, py] = [cx - r.left, cy - r.top]
    v.x = px - ((px - v.x) * nova) / v.escala
    v.y = py - ((py - v.y) * nova) / v.escala
    v.escala = nova
    aplicar(suave)
  }
  const alternar = (x: number, y: number) => ampliarEm(vista.current.escala > 1.05 ? 1 : 2.4, x, y, true)

  const descer = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dedos.current.size === 1) {
      const t = toque.current
      if (e.timeStamp - t.em < 300 && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 30) {
        t.em = 0
        alternar(e.clientX, e.clientY)
      } else toque.current = { em: e.timeStamp, x: e.clientX, y: e.clientY }
    } else if (dedos.current.size === 2) {
      const [a, b] = [...dedos.current.values()] as [{ x: number; y: number }, { x: number; y: number }]
      pinca.current = { distancia: Math.hypot(a.x - b.x, a.y - b.y), escala: vista.current.escala }
    }
  }
  const mover = (e: PointerEvent) => {
    const antes = dedos.current.get(e.pointerId)
    if (!antes) return
    const { current: v } = vista
    if (dedos.current.size === 1) {
      v.x += e.clientX - antes.x
      v.y += e.clientY - antes.y
      aplicar()
    }
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (dedos.current.size === 2 && pinca.current) {
      const [a, b] = [...dedos.current.values()] as [{ x: number; y: number }, { x: number; y: number }]
      ampliarEm((pinca.current.escala * Math.hypot(a.x - b.x, a.y - b.y)) / pinca.current.distancia, (a.x + b.x) / 2, (a.y + b.y) / 2)
    }
  }
  const subir = (e: PointerEvent) => {
    dedos.current.delete(e.pointerId)
    pinca.current = null
  }

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={area} className={cx('absolute inset-0 touch-none overflow-hidden', ampliada ? 'cursor-grab' : 'cursor-zoom-in')} onPointerDown={descer} onPointerMove={mover} onPointerUp={subir} onPointerCancel={subir} onWheel={(e) => {
        if (e.ctrlKey) ampliarEm(vista.current.escala * (1 - e.deltaY / 200), e.clientX, e.clientY)
        else {
          vista.current.y -= e.deltaY
          vista.current.x -= e.deltaX
          aplicar()
        }
      }}>
        <img ref={alvo} src={imagem.url} alt={descricao} draggable={false} className="max-w-none origin-top-left select-none" />
      </div>
      <button
        type="button"
        aria-label={ampliada ? 'Reduzir imagem' : 'Ampliar imagem'}
        className="absolute right-4 bottom-[max(1rem,var(--seguro-base))] grid size-13 place-items-center rounded-full border border-linha2 bg-chapa3/95 shadow-lg"
        onClick={() => {
          const r = area.current!.getBoundingClientRect()
          alternar(r.left + r.width / 2, r.top + r.height / 2)
        }}
      >
        {ampliada ? <ZoomOut size={23} aria-hidden /> : <ZoomIn size={23} aria-hidden />}
      </button>
    </div>
  )
}
