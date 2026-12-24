import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { confirmar } from './avisos'

/** Pergunta antes de sair de um formulário com mudanças não gravadas. */
export function useProtegerSaida(mudou: () => boolean) {
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => currentLocation.pathname !== nextLocation.pathname && mudou())
  useEffect(() => {
    if (bloqueio.state !== 'blocked') return
    void confirmar({ titulo: 'Sair sem salvar?', texto: 'As mudanças feitas nesta tela serão perdidas.', confirmar: 'Sair sem salvar', cancelar: 'Continuar editando', perigo: true }).then((sim) => (sim ? bloqueio.proceed() : bloqueio.reset()))
  }, [bloqueio])
}
