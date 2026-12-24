import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { aplicarAparencia } from '@/app/aparencia'
import { registrarServiceWorker } from '@/app/atualizacao'
import { TelaDeFalha } from '@/app/falha'
import { escutarInstalacao, protegerArmazenamento } from '@/app/instalacao'
import { acompanharTeclado } from '@/app/teclado'
import { banco } from '@/data/banco'
import { prepararBanco } from '@/data/semear'
import '@/styles/index.css'

escutarInstalacao()
acompanharTeclado()

const raiz = createRoot(document.getElementById('app')!)

async function preparar() {
  await prepararBanco()
  const config = await banco.configuracoes.get('app')
  if (config) aplicarAparencia(config.cores.destaque)
}

preparar().then(
  () => {
    raiz.render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
    void protegerArmazenamento()
    void registrarServiceWorker()
  },
  (erro) => {
    console.error(erro)
    raiz.render(<TelaDeFalha erro={erro} titulo="O armazenamento do aparelho não abriu" />)
  },
)
