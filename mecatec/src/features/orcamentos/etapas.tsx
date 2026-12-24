/** As seis etapas do orçamento, como as marchas de um câmbio. */
import { Check } from 'lucide-react'
import { pendenciasParaEmitir } from '@/domain/orcamento'
import type { Orcamento } from '@/domain/tipos'
import { cx } from '@/ui/base'

export const ETAPAS = ['Cliente', 'Veículo', 'Peças', 'Serviços', 'Valores', 'Finalizar'] as const

function etapasProntas(o: Orcamento): boolean[] {
  const temPeca = o.itens.some((i) => i.tipo === 'peca')
  const temServico = o.itens.some((i) => i.tipo === 'servico')
  return [Boolean(o.cliente?.nome), Boolean(o.veiculo), temPeca, temServico, o.itens.length > 0 && o.etapa > 4, o.versoes.length > 0 && !pendenciasParaEmitir(o).length && o.status !== 'elaboracao']
}

export function BarraDeEtapas({ orcamento, irPara }: { orcamento: Orcamento; irPara: (etapa: number) => void }) {
  const prontas = etapasProntas(orcamento)
  return (
    <ol className="grid grid-cols-6 gap-1.5" aria-label="Etapas do orçamento">
      {ETAPAS.map((nome, i) => {
        const atual = orcamento.etapa === i
        return (
          <li key={nome}>
            <button type="button" onClick={() => irPara(i)} aria-current={atual ? 'step' : undefined} className="group w-full py-0.5">
              <span className="sr-only">Etapa {i + 1}: </span>
              <span
                aria-hidden
                className={cx(
                  'chanfro relative mx-auto grid h-9 w-full place-items-center font-display text-sm font-bold transition-colors duration-200',
                  atual ? 'bg-linear-to-b from-[color-mix(in_srgb,var(--destaque-acao)_82%,#fff)] to-(--destaque-acao) text-white' : prontas[i] ? 'bg-[color-mix(in_srgb,var(--destaque-acao)_30%,#11161e)] text-destaque' : 'bg-chapa3 text-fraca',
                )}
              >
                {prontas[i] && !atual ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              <span className={cx('mt-1 block truncate text-center text-[0.6875rem] font-semibold', atual ? 'text-tinta' : 'text-fraca')}>{nome}</span>
              {prontas[i] && <span className="sr-only">, preenchida</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
