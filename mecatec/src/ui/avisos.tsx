/** Avisos rápidos e confirmações, chamados de qualquer lugar do aplicativo. */
import { Check, Info, TriangleAlert } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useSyncExternalStore } from 'react'
import { Botao, cx } from './base'
import { Folha } from './folha'

interface Aviso {
  id: number
  texto: string
  tom: 'ok' | 'info' | 'erro'
  acao?: { nome: string; executar: () => unknown }
}

interface Pergunta {
  titulo: string
  texto?: ReactNode
  confirmar: string
  cancelar?: string
  perigo?: boolean
}

interface Estado {
  avisos: Aviso[]
  pergunta: (Pergunta & { responder: (sim: boolean) => void }) | null
}

let estado: Estado = { avisos: [], pergunta: null }
const ouvintes = new Set<() => void>()
const publicar = (novo: Partial<Estado>) => {
  estado = { ...estado, ...novo }
  for (const f of ouvintes) f()
}
const assinar = (f: () => void) => {
  ouvintes.add(f)
  return () => ouvintes.delete(f)
}

let sequencia = 0
const dispensar = (id: number) => publicar({ avisos: estado.avisos.filter((a) => a.id !== id) })

export function avisar(texto: string, opcoes: { tom?: Aviso['tom']; acao?: Aviso['acao'] } = {}) {
  const id = ++sequencia
  // Um aviso por vez: o novo toma o lugar do anterior, a menos que ele ofereça "Desfazer".
  publicar({ avisos: [...estado.avisos.filter((a) => a.acao).slice(-1), { id, texto, tom: opcoes.tom ?? 'ok', acao: opcoes.acao }] })
  setTimeout(() => dispensar(id), opcoes.acao ? 8000 : opcoes.tom ? 4500 : 2800)
}

/** Mostra uma falha em linguagem simples e registra o detalhe técnico no console. */
export function avisarErro(texto: string, erro?: unknown) {
  if (erro) console.error(texto, erro)
  const cheio = erro instanceof DOMException && erro.name === 'QuotaExceededError'
  avisar(cheio ? 'O iPhone está sem espaço para gravar. Libere armazenamento e tente de novo.' : texto, { tom: 'erro' })
}

export function confirmar(pergunta: Pergunta): Promise<boolean> {
  estado.pergunta?.responder(false)
  return new Promise((resolve) => {
    publicar({
      pergunta: {
        ...pergunta,
        responder: (sim) => {
          publicar({ pergunta: null })
          resolve(sim)
        },
      },
    })
  })
}

const ICONES = { ok: Check, info: Info, erro: TriangleAlert }

export function Avisos() {
  const { avisos, pergunta } = useSyncExternalStore(assinar, () => estado)
  const caixa = useRef<HTMLDivElement>(null)
  const resposta = useRef(false)

  useEffect(() => {
    // Na camada superior do navegador, o aviso aparece mesmo com uma folha aberta.
    const c = caixa.current
    if (!c?.showPopover) return
    if (c.matches(':popover-open')) c.hidePopover()
    if (avisos.length) c.showPopover()
  }, [avisos])

  return (
    <>
      <div ref={caixa} popover="manual" role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(var(--seguro-topo)+8px)] bottom-auto z-50 m-0 mx-auto w-full max-w-[34rem] space-y-2 border-0 bg-transparent px-3 text-tinta">
        {avisos.map(({ id, texto, tom, acao }) => {
          const Icone = ICONES[tom]
          return (
            <div key={id} onClick={acao ? undefined : () => dispensar(id)} className="surge pointer-events-auto flex min-h-13 items-center gap-3 rounded-md border border-linha2 bg-chapa3 py-1.5 pr-2 pl-4 shadow-[0_14px_34px_rgb(0_0_0/.6)]">
              <Icone size={21} className={cx('shrink-0', tom === 'ok' ? 'text-ok' : tom === 'erro' ? 'text-erro' : 'text-destaque')} aria-hidden />
              <span className="min-w-0 flex-1 py-1.5 text-sm font-medium">{texto}</span>
              {acao && (
                <Botao
                  tom="texto"
                  tamanho="p"
                  onClick={() => {
                    dispensar(id)
                    void acao.executar()
                  }}
                >
                  {acao.nome}
                </Botao>
              )}
            </div>
          )
        })}
      </div>
      {pergunta && (
        <Folha
          key={pergunta.titulo}
          titulo={pergunta.titulo}
          aoFechar={() => {
            const sim = resposta.current
            resposta.current = false
            pergunta.responder(sim)
          }}
          rodape={(fechar) => (
            <div className="grid gap-2.5">
              <Botao
                largo
                tom={pergunta.perigo ? 'perigo' : 'acao'}
                onClick={() => {
                  resposta.current = true
                  fechar()
                }}
              >
                {pergunta.confirmar}
              </Botao>
              <Botao largo tom="contorno" onClick={fechar}>
                {pergunta.cancelar ?? 'Cancelar'}
              </Botao>
            </div>
          )}
        >
          {pergunta.texto && <div className="text-suave">{pergunta.texto}</div>}
        </Folha>
      )}
    </>
  )
}
