import { formatarMoeda } from '@/domain/dinheiro'
import { formatarNumero, nomeDoVeiculo } from '@/domain/orcamento'
import type { Orcamento, StatusOrcamento } from '@/domain/tipos'
import { formatarData, hoje, somarDias } from '@/domain/validacao'
import { Etiqueta, EtiquetaStatus, Linha, Placa } from '@/ui/base'

const EM_ABERTO: ReadonlySet<StatusOrcamento> = new Set(['enviado', 'aguardando'])

/** Enviado ou aguardando resposta depois da data de validade. */
export function estaVencido(o: Orcamento): boolean {
  const ultima = o.versoes.at(-1)
  return Boolean(ultima && EM_ABERTO.has(o.status) && ultima.documento.validade < hoje())
}

export const caminhoDoOrcamento = (o: Pick<Orcamento, 'id' | 'versoes'>) => (o.versoes.length ? `/orcamentos/${o.id}` : `/orcamentos/${o.id}/editar`)

export function LinhaOrcamento({ orcamento: o, semCliente }: { orcamento: Orcamento; semCliente?: boolean }) {
  const veiculo = o.veiculo && nomeDoVeiculo(o.veiculo)
  return (
    <Linha
      para={caminhoDoOrcamento(o)}
      seta={false}
      titulo={
        <span className="flex items-baseline gap-2">
          <span className="numeros font-display text-sm text-destaque">{formatarNumero(o.numero, o.demonstracao)}</span>
          <span className="min-w-0 flex-1 truncate">{semCliente ? veiculo || 'Sem veículo' : (o.cliente?.nome ?? 'Cliente a definir')}</span>
          <span className="numeros shrink-0">{formatarMoeda(o.total)}</span>
        </span>
      }
      detalhe={
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <EtiquetaStatus status={o.status} />
          {estaVencido(o) && <Etiqueta tom="erro">Vencido</Etiqueta>}
          {o.veiculo?.placa && <Placa texto={o.veiculo.placa} />}
          <span className="min-w-0 truncate">{[!semCliente && veiculo, formatarData(o.data)].filter(Boolean).join(' · ')}</span>
        </span>
      }
    />
  )
}

export const somarValidade = (dias: number) => formatarData(somarDias(hoje(), dias))
