/** Em que situação o aplicativo está rodando e como instalá-lo. */
import { useSyncExternalStore } from 'react'
import { ehIOS } from '@/documento/compartilhar'

interface EventoDeInstalacao extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export const estaInstalado = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** Navegador embutido em outro aplicativo (WhatsApp, Instagram): não instala nem guarda bem os dados. */
export const estaEmbutido = () => ehIOS() && !estaInstalado() && (/FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(navigator.userAgent) || !/Safari\//.test(navigator.userAgent))

let convite: EventoDeInstalacao | null = null
const ouvintes = new Set<() => void>()
const avisarTodos = () => {
  for (const f of ouvintes) f()
}

export function escutarInstalacao() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    convite = e as EventoDeInstalacao
    avisarTodos()
  })
  window.addEventListener('appinstalled', () => {
    convite = null
    avisarTodos()
  })
}

/** Em navegadores que oferecem instalação por botão (Android e computador). */
export function useConvite(): (() => Promise<boolean>) | null {
  const atual = useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => convite,
  )
  return (
    atual &&
    (async () => {
      await atual.prompt()
      const { outcome } = await atual.userChoice
      if (outcome === 'accepted') {
        convite = null
        avisarTodos()
      }
      return outcome === 'accepted'
    })
  )
}

/** Pede ao navegador que não descarte os dados quando faltar espaço. */
export async function protegerArmazenamento(): Promise<boolean> {
  try {
    return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false
  } catch {
    return false
  }
}
