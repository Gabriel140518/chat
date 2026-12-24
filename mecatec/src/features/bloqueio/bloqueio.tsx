/** Trava de tela do aplicativo: teclado numérico, Face ID e código de recuperação. */
import { Delete, KeyRound, ScanFace } from 'lucide-react'
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import simbolo from '@/assets/brand/simbolo-metalico.svg'
import { type Bloqueio, conferirBiometria, conferirSenha, lerBloqueio, removerBloqueio } from '@/data/bloqueio'
import { avisar } from '@/ui/avisos'
import { Botao, cx, Girando } from '@/ui/base'
import { CampoTexto } from '@/ui/campos'

const MAXIMO = 8
const MINIMO = 4

/** Teclado grande, para usar com a mão ocupada. Também aceita teclado físico. */
export function TecladoNumerico({ valor, aoMudar, aoEnviar, tremer, extra, ocupado, rotulo = 'Entrar' }: { valor: string; aoMudar: (v: string) => void; aoEnviar: () => void; tremer?: number; extra?: ReactNode; ocupado?: boolean; rotulo?: string }) {
  const digitar = (d: string) => !ocupado && valor.length < MAXIMO && aoMudar(valor + d)
  const apagar = () => !ocupado && aoMudar(valor.slice(0, -1))
  const acoes = useRef({ digitar, apagar, aoEnviar })
  acoes.current = { digitar, apagar, aoEnviar }
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.target as Element).closest('input,textarea')) return
      if (/^\d$/.test(e.key)) acoes.current.digitar(e.key)
      else if (e.key === 'Backspace') acoes.current.apagar()
      else if (e.key === 'Enter') acoes.current.aoEnviar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
  const tecla = 'grid h-17 place-items-center rounded-md border border-linha bg-chapa2 font-display text-xl font-semibold transition active:scale-95 active:bg-chapa3 disabled:opacity-40'
  return (
    <div className="mx-auto w-full max-w-76">
      <div key={tremer} role="status" aria-label={`${valor.length} números digitados`} className={cx('mb-7 flex h-5 items-center justify-center gap-3.5', Boolean(tremer) && 'animate-[tremor_.4s]')}>
        {Array.from({ length: Math.max(MINIMO, valor.length) }, (_, i) => (
          <span key={i} className={cx('size-3.5 rounded-full border-2 transition', i < valor.length ? 'border-destaque bg-destaque' : 'border-linha2')} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className={tecla} aria-disabled={ocupado} onClick={() => digitar(d)}>
            {d}
          </button>
        ))}
        {extra ?? <span />}
        <button type="button" className={tecla} aria-disabled={ocupado} onClick={() => digitar('0')}>
          0
        </button>
        <button type="button" className={tecla} aria-label="Apagar" disabled={!valor} onClick={apagar}>
          <Delete size={25} aria-hidden />
        </button>
      </div>
      <Botao largo className="mt-3.5" ocupado={ocupado} disabled={valor.length < MINIMO} onClick={aoEnviar}>
        {rotulo}
      </Botao>
    </div>
  )
}

const contagem = (ms: number) => (ms >= 60_000 ? `${Math.ceil(ms / 60_000)} min` : `${Math.ceil(ms / 1000)} s`)

function TelaBloqueio({ bloqueio, aoLiberar }: { bloqueio: Bloqueio; aoLiberar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [senha, setSenha] = useState('')
  const [codigo, setCodigo] = useState<string | null>(null)
  const [mensagem, setMensagem] = useState('')
  const [tremer, setTremer] = useState(0)
  const [ocupado, setOcupado] = useState(false)
  const [suspenso, setSuspenso] = useState(bloqueio.suspensoAte)
  const [agora, setAgora] = useState(Date.now)
  const espera = suspenso - agora

  useLayoutEffect(() => {
    // Diálogo modal: cobre também as folhas que estiverem abertas.
    const d = dialogo.current!
    d.showModal()
    d.focus()
    return () => d.close()
  }, [])
  useEffect(() => {
    if (espera <= 0) return
    const t = setInterval(() => setAgora(Date.now()), 500)
    return () => clearInterval(t)
  }, [espera > 0])

  const conferir = async (texto: string, tipo: 'senha' | 'recuperacao') => {
    if (ocupado) return
    setOcupado(true)
    const r = await conferirSenha(texto, tipo)
    setOcupado(false)
    if (r.ok) {
      if (tipo === 'recuperacao') {
        await removerBloqueio()
        avisar('Bloqueio removido. Crie uma nova senha em Configurações.', { tom: 'info' })
      }
      return aoLiberar()
    }
    setSenha('')
    setTremer((n) => n + 1)
    setSuspenso(r.suspensoAte)
    setAgora(Date.now())
    setMensagem(r.restantes ? `${tipo === 'senha' ? 'Senha incorreta' : 'Código incorreto'}. Restam ${r.restantes} ${r.restantes === 1 ? 'tentativa' : 'tentativas'}.` : '')
  }

  const biometria = async () => {
    try {
      if (await conferirBiometria(bloqueio.biometria)) aoLiberar()
    } catch {
      setMensagem('O Face ID não confirmou. Use a senha.')
    }
  }

  return (
    <dialog ref={dialogo} tabIndex={-1} aria-label="MECATEC bloqueado" onCancel={(e) => e.preventDefault()} className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-fundo p-0 text-tinta outline-none backdrop:bg-fundo">
      <div className="mx-auto grid min-h-full max-w-md content-center px-6 pt-[calc(var(--seguro-topo)+1rem)] pb-[calc(var(--seguro-base)+1rem)]">
        <img src={simbolo} alt="MECATEC" width={240} height={120} className="mx-auto mb-6 h-auto w-28" />
        <p className="mb-6 min-h-12 text-center text-suave" aria-live="assertive">
          {espera > 0 ? `Muitas tentativas. Tente de novo em ${contagem(espera)}.` : mensagem || (codigo === null ? 'Digite a senha para entrar' : 'Digite o código de recuperação')}
        </p>
        {codigo === null ? (
          <>
            <TecladoNumerico
              valor={senha}
              aoMudar={(v) => {
                setSenha(v)
                setMensagem('')
              }}
              aoEnviar={() => senha.length >= MINIMO && espera <= 0 && void conferir(senha, 'senha')}
              tremer={tremer}
              ocupado={ocupado || espera > 0}
              extra={
                bloqueio.biometria ? (
                  <button type="button" aria-label="Entrar com Face ID ou Touch ID" onClick={() => void biometria()} className="grid h-17 place-items-center rounded-md text-destaque active:bg-chapa3">
                    <ScanFace size={31} aria-hidden />
                  </button>
                ) : undefined
              }
            />
            <Botao tom="texto" tamanho="p" className="mx-auto mt-4" onClick={() => { setCodigo(''); setMensagem('') }}>
              Esqueci a senha
            </Botao>
          </>
        ) : (
          <div className="grid gap-3">
            <CampoTexto rotulo="Código de recuperação" valor={codigo} aoMudar={(v) => setCodigo(v.toUpperCase())} placeholder="XXXX-XXXX-XXXX" autoCapitalize="characters" autoCorrect="off" spellCheck={false} dica="Mostrado quando a senha foi criada. Ao usar, a senha é removida." />
            <Botao largo icone={KeyRound} ocupado={ocupado} disabled={codigo.replace(/[^A-Z0-9]/g, '').length < 12 || espera > 0} onClick={() => void conferir(codigo, 'recuperacao')}>
              Recuperar acesso
            </Botao>
            <Botao largo tom="contorno" onClick={() => { setCodigo(null); setMensagem('') }}>
              Voltar para a senha
            </Botao>
          </div>
        )}
      </div>
    </dialog>
  )
}

/** Mostra a trava ao abrir e quando o aplicativo volta depois do tempo escolhido. */
export function Trava({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<'lendo' | 'livre' | Bloqueio>('lendo')
  const saiuEm = useRef(0)
  const liberado = useRef(false)
  const jaAbriu = useRef(false)
  if (estado === 'livre') jaAbriu.current = true

  const verificar = useCallback(async () => {
    const b = await lerBloqueio()
    if (b && !liberado.current) setEstado(b)
    else setEstado((e) => (e === 'lendo' ? 'livre' : e))
  }, [])

  useEffect(() => {
    void verificar()
    const mudou = async () => {
      if (document.visibilityState === 'hidden') {
        saiuEm.current = Date.now()
        return
      }
      const b = await lerBloqueio()
      if (!b || !saiuEm.current || Date.now() - saiuEm.current < b.minutos * 60_000) return
      liberado.current = false
      setEstado(b)
    }
    document.addEventListener('visibilitychange', mudou)
    return () => document.removeEventListener('visibilitychange', mudou)
  }, [verificar])

  if (estado === 'lendo')
    return (
      <div className="grid min-h-dvh place-items-center text-fraca">
        <Girando tamanho={28} />
      </div>
    )
  const travado = estado !== 'livre'
  return (
    <>
      {/* Na abertura travada, nada do conteúdo chega a ser montado. */}
      {jaAbriu.current && <div inert={travado}>{children}</div>}
      {travado && (
        <TelaBloqueio
          bloqueio={estado}
          aoLiberar={() => {
            liberado.current = true
            setEstado('livre')
          }}
        />
      )}
    </>
  )
}
