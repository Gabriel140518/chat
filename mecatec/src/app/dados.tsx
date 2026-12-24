/** Dados que quase toda tela usa, sempre em sincronia com o banco. */
import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, type ReactNode, useContext, useMemo, useState } from 'react'
import { useNavigationType } from 'react-router'
import { banco } from '@/data/banco'
import type { Categoria, Cliente, Configuracoes, Fornecedor, Veiculo } from '@/domain/tipos'

interface Dados {
  config: Configuracoes
  clientes: Cliente[]
  veiculos: Veiculo[]
  categorias: Categoria[]
  fornecedores: Fornecedor[]
}

const Contexto = createContext<Dados | null>(null)
/** Ordem alfabética do português: Ágata vem antes de Bruno. */
const porNome = <T extends { nome: string }>(l: T[]) => l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))

export function ProvedorDados({ children }: { children: ReactNode }) {
  const config = useLiveQuery(() => banco.configuracoes.get('app'))
  const clientes = useLiveQuery(() => banco.clientes.toArray().then(porNome))
  const veiculos = useLiveQuery(() => banco.veiculos.toArray())
  const categorias = useLiveQuery(() => banco.categorias.toArray().then((l) => l.sort((a, b) => a.ordem - b.ordem)))
  const fornecedores = useLiveQuery(() => banco.fornecedores.toArray().then(porNome))
  const dados = useMemo(
    () => (config && clientes && veiculos && categorias && fornecedores ? { config, clientes, veiculos, categorias, fornecedores } : null),
    [config, clientes, veiculos, categorias, fornecedores],
  )
  return dados && <Contexto value={dados}>{children}</Contexto>
}

export function useDados(): Dados {
  const dados = useContext(Contexto)
  if (!dados) throw new Error('useDados fora do ProvedorDados')
  return dados
}

const buscas = new Map<string, string>()

/** Texto de busca que sobrevive ao abrir um resultado e voltar para a lista. */
export function useBuscaLembrada(chave: string) {
  const voltando = useNavigationType() === 'POP'
  const [texto, setTexto] = useState(() => (voltando ? (buscas.get(chave) ?? '') : ''))
  const mudar = (novo: string) => {
    buscas.set(chave, novo)
    setTexto(novo)
  }
  return [texto, mudar] as const
}

const memoria = new Map<string, unknown>()

/**
 * Consulta que se atualiza sozinha e lembra o último resultado: ao voltar para uma
 * lista, ela aparece pronta e a rolagem retorna ao mesmo ponto.
 */
export function useConsulta<T>(chave: string, consulta: () => Promise<T>): T | undefined {
  const resultado = useLiveQuery(async () => {
    const valor = await consulta()
    memoria.set(chave, valor)
    return { chave, valor }
  }, [chave])
  return resultado?.chave === chave ? resultado.valor : (memoria.get(chave) as T | undefined)
}
