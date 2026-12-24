/** Registro do Service Worker e aviso de nova versão. */
import { avisar } from '@/ui/avisos'

const INTERVALO = 60 * 60_000
let registro: ServiceWorkerRegistration | undefined

/** A troca só acontece quando a pessoa aceita ou reabre o aplicativo: nunca no meio de um orçamento. */
function oferecer(esperando: ServiceWorker) {
  avisar('Nova versão pronta para usar.', { tom: 'info', acao: { nome: 'Atualizar', executar: () => esperando.postMessage('ativar') } })
}

export async function registrarServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  // Na primeira visita, o Service Worker assume a página já aberta: ela não precisa recarregar.
  let assumiu = Boolean(navigator.serviceWorker.controller)
  let recarregando = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!assumiu) assumiu = true
    else if (!recarregando) {
      recarregando = true
      window.location.reload()
    }
  })
  try {
    registro = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
  } catch (erro) {
    console.error('Service Worker não registrado', erro)
    return
  }
  if (registro.waiting && assumiu) oferecer(registro.waiting)
  registro.addEventListener('updatefound', () => {
    const novo = registro!.installing
    novo?.addEventListener('statechange', () => novo.state === 'installed' && navigator.serviceWorker.controller && oferecer(novo))
  })
  let ultima = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - ultima < INTERVALO) return
    ultima = Date.now()
    registro!.update().catch(() => {})
  })
}

/** Logo que a conexão volta, o primeiro pedido às vezes ainda falha no Safari: tenta mais uma vez. */
export async function buscarNovidade(r: Pick<ServiceWorkerRegistration, 'update'>, pausa = 1000) {
  try {
    await r.update()
  } catch {
    await new Promise((seguir) => setTimeout(seguir, pausa))
    await r.update()
  }
}

export type ResultadoAtualizacao = 'atual' | 'encontrada' | 'sem-conexao' | 'indisponivel'

/** Espera a versão nova terminar de baixar; falso se o download foi interrompido. */
const baixou = (novo: ServiceWorker) =>
  new Promise<boolean>((resolver) => {
    const conferir = () => novo.state !== 'installing' && resolver(novo.state !== 'redundant')
    novo.addEventListener('statechange', conferir)
    conferir()
  })

export async function procurarAtualizacao(): Promise<ResultadoAtualizacao> {
  if (!registro) return 'indisponivel'
  try {
    await buscarNovidade(registro)
  } catch {
    return 'sem-conexao'
  }
  // Quando o download termina, o aviso com o botão "Atualizar" aparece sozinho.
  if (registro.installing) return (await baixou(registro.installing)) ? 'encontrada' : 'sem-conexao'
  if (!registro.waiting) return 'atual'
  oferecer(registro.waiting)
  return 'encontrada'
}

/** Pronto para abrir sem internet: há um Service Worker ativo controlando a página. */
export const prontoSemInternet = () => Boolean(navigator.serviceWorker?.controller)
