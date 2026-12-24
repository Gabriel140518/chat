import { useEffect } from 'react'
import { createHashRouter, Navigate, Outlet, RouterProvider, ScrollRestoration } from 'react-router'
import { Trava } from '@/features/bloqueio/bloqueio'
import { TelaCatalogo } from '@/features/catalogo/telaCatalogo'
import { TelaPeca } from '@/features/catalogo/telaPeca'
import { TelaServico } from '@/features/catalogo/telaServico'
import { TelaCliente, TelaClientes, TelaVeiculo, TelaVeiculos } from '@/features/clientes/telas'
import { TelaAjusteOrcamento, TelaAparencia, TelaCategorias, TelaFornecedores, TelaPrecos } from '@/features/configuracoes/ajustes'
import { TelaConfiguracoes, TelaInstalar, TelaSobre } from '@/features/configuracoes/central'
import { TelaBackup } from '@/features/configuracoes/copia'
import { TelaEmpresa } from '@/features/configuracoes/empresa'
import { TelaSeguranca } from '@/features/configuracoes/seguranca'
import { TelaInicio } from '@/features/inicio/tela'
import { BoasVindas } from '@/features/instalacao/boasVindas'
import { TelaEditor } from '@/features/orcamentos/telaEditor'
import { TelaOrcamentos } from '@/features/orcamentos/telaLista'
import { TelaOrcamento } from '@/features/orcamentos/telaOrcamento'
import { Avisos } from '@/ui/avisos'
import { aplicarAparencia } from './aparencia'
import { aquecerCatalogo } from './catalogo'
import { ProvedorDados, useDados } from './dados'
import { Barreira, FalhaDeRota } from './falha'

function Moldura() {
  const { config } = useDados()
  useEffect(() => aplicarAparencia(config.cores.destaque), [config.cores.destaque])
  useEffect(() => {
    // O catálogo carrega assim que a primeira tela termina de aparecer.
    const espera = setTimeout(aquecerCatalogo, 300)
    return () => clearTimeout(espera)
  }, [])
  if (!config.configuradoEm) return <BoasVindas />
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}

const rotas = createHashRouter([
  {
    element: <Moldura />,
    errorElement: <FalhaDeRota />,
    children: [
      { path: '/', element: <TelaInicio /> },
      { path: '/orcamentos', element: <TelaOrcamentos /> },
      { path: '/orcamentos/:id', element: <TelaOrcamento /> },
      { path: '/orcamentos/:id/editar', element: <TelaEditor /> },
      { path: '/clientes', element: <TelaClientes /> },
      { path: '/clientes/:id', element: <TelaCliente /> },
      { path: '/veiculos', element: <TelaVeiculos /> },
      { path: '/veiculos/:id', element: <TelaVeiculo /> },
      { path: '/catalogo', element: <TelaCatalogo /> },
      { path: '/catalogo/pecas/:id', element: <TelaPeca /> },
      { path: '/catalogo/servicos/:id', element: <TelaServico /> },
      { path: '/configuracoes', element: <TelaConfiguracoes /> },
      { path: '/configuracoes/empresa', element: <TelaEmpresa /> },
      { path: '/configuracoes/orcamento', element: <TelaAjusteOrcamento /> },
      { path: '/configuracoes/precos', element: <TelaPrecos /> },
      { path: '/configuracoes/aparencia', element: <TelaAparencia /> },
      { path: '/configuracoes/categorias', element: <TelaCategorias /> },
      { path: '/configuracoes/fornecedores', element: <TelaFornecedores /> },
      { path: '/configuracoes/seguranca', element: <TelaSeguranca /> },
      { path: '/configuracoes/backup', element: <TelaBackup /> },
      { path: '/configuracoes/instalar', element: <TelaInstalar /> },
      { path: '/configuracoes/sobre', element: <TelaSobre /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export function App() {
  return (
    <Barreira>
      <Trava>
        <ProvedorDados>
          <RouterProvider router={rotas} />
        </ProvedorDados>
      </Trava>
      <Avisos />
    </Barreira>
  )
}
