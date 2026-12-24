/** Estado do orçamento em edição, com salvamento automático. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { useDados } from '@/app/dados'
import { banco } from '@/data/banco'
import { registrarUso, salvarOrcamento } from '@/data/repositorio'
import { calcular } from '@/domain/calculo'
import { dadosDoCliente, dadosDoVeiculo, emitirVersao, orcamentoVazio, reabrirParaEdicao } from '@/domain/orcamento'
import type { Cliente, Orcamento, Veiculo } from '@/domain/tipos'
import { avisarErro } from '@/ui/avisos'

const ESPERA = 450

export type Situacao = 'novo' | 'salvando' | 'salvo' | 'erro'
export type Mudar = (fn: (o: Orcamento) => Orcamento) => void

export const comCliente = (o: Orcamento, c: Cliente): Orcamento => ({
  ...o,
  clienteId: c.id,
  cliente: dadosDoCliente(c),
  // Veículo de outro cliente não pode continuar no orçamento.
  ...(o.clienteId === c.id ? {} : { veiculoId: '', veiculo: null }),
})

export const comVeiculo = (o: Orcamento, v: Veiculo): Orcamento => ({ ...o, veiculoId: v.id, veiculo: dadosDoVeiculo(v) })

export function useEditor() {
  const { id = 'novo' } = useParams()
  const [parametros] = useSearchParams()
  const { config, clientes, veiculos } = useDados()
  const navegar = useNavigate()
  const [orcamento, setOrcamento] = useState<Orcamento | null>(null)
  const [ausente, setAusente] = useState(false)
  const [situacao, setSituacao] = useState<Situacao>('novo')
  const atual = useRef<Orcamento | null>(null)
  const pendente = useRef(false)
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined)
  const fila = useRef<Promise<void>>(Promise.resolve())

  const publicar = (o: Orcamento) => {
    atual.current = o
    setOrcamento(o)
  }

  /** Grava o que estiver pendente. As gravações entram em fila para nunca se cruzarem. */
  const gravar = useCallback((): Promise<void> => {
    clearTimeout(espera.current)
    if (!pendente.current) return fila.current
    pendente.current = false
    fila.current = fila.current.then(async () => {
      const o = atual.current!
      try {
        const salvo = await salvarOrcamento(o)
        if (!atual.current!.numero && salvo.numero) publicar({ ...atual.current!, numero: salvo.numero })
        setSituacao(pendente.current ? 'salvando' : 'salvo')
      } catch (erro) {
        pendente.current = true
        setSituacao('erro')
        avisarErro('Não foi possível salvar. Seus dados continuam na tela.', erro)
      }
    })
    return fila.current
  }, [])

  const agendar = useCallback(() => {
    pendente.current = true
    setSituacao('salvando')
    clearTimeout(espera.current)
    espera.current = setTimeout(() => void gravar(), ESPERA)
  }, [gravar])

  useEffect(() => {
    if (atual.current && (id === 'novo' || atual.current.id === id)) return
    if (id === 'novo') {
      let novo = orcamentoVazio(config)
      const cliente = clientes.find((c) => c.id === parametros.get('cliente'))
      if (cliente) {
        const dele = veiculos.filter((v) => v.clienteId === cliente.id)
        const veiculo = dele.find((v) => v.id === parametros.get('veiculo')) ?? (dele.length === 1 ? dele[0] : undefined)
        novo = { ...comCliente(novo, cliente), etapa: 1 }
        if (veiculo) novo = comVeiculo(novo, veiculo)
      }
      publicar(novo)
      if (cliente) agendar()
      return
    }
    let valido = true
    void banco.orcamentos.get(id).then((o) => {
      if (!valido) return
      if (!o) return setAusente(true)
      publicar(o)
      setSituacao('salvo')
    })
    return () => {
      valido = false
    }
  }, [id])

  // Depois da primeira gravação, o endereço passa a apontar para o orçamento salvo.
  useEffect(() => {
    if (id === 'novo' && situacao === 'salvo' && atual.current) navegar(`/orcamentos/${atual.current.id}/editar`, { replace: true })
  }, [id, situacao, navegar])

  useEffect(() => {
    const guardar = () => void gravar()
    const aoOcultar = () => document.visibilityState === 'hidden' && guardar()
    document.addEventListener('visibilitychange', aoOcultar)
    window.addEventListener('pagehide', guardar)
    return () => {
      document.removeEventListener('visibilitychange', aoOcultar)
      window.removeEventListener('pagehide', guardar)
      guardar()
    }
  }, [gravar])

  const mudar: Mudar = useCallback(
    (fn) => {
      const depois = fn(atual.current!)
      if (depois === atual.current) return
      publicar({ ...reabrirParaEdicao(depois), total: calcular(depois.itens, depois.desconto).total, atualizadoEm: new Date().toISOString() })
      agendar()
    },
    [agendar],
  )

  /** Trocar de etapa não altera o conteúdo nem a situação do orçamento. */
  const irPara = useCallback(
    (etapa: number) => {
      const o = atual.current!
      if (o.etapa === etapa) return
      publicar({ ...o, etapa })
      window.scrollTo({ top: 0 })
      if (o.numero || o.demonstracao) agendar()
    },
    [agendar],
  )

  const finalizar = useCallback(async () => {
    await gravar()
    const primeira = !atual.current!.versoes.length
    const { orcamento: emitido } = emitirVersao(atual.current!, config)
    publicar({ ...emitido, etapa: 5 })
    pendente.current = true
    await gravar()
    if (pendente.current) throw new Error('O orçamento não foi gravado.')
    if (primeira && !emitido.demonstracao) for (const i of emitido.itens) await registrarUso(i.tipo, i.catalogoId)
    return emitido.id
  }, [config, gravar])

  return { orcamento, ausente, situacao, mudar, irPara, finalizar, gravar }
}
