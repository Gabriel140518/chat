/** Etapa 6: condições do orçamento e conferência antes de gerar a imagem. */
import { CircleAlert, Pencil } from 'lucide-react'
import { useDados } from '@/app/dados'
import { formatarMoeda } from '@/domain/dinheiro'
import { nomeDoVeiculo, pendenciasParaEmitir } from '@/domain/orcamento'
import type { CondicoesOrcamento, Orcamento } from '@/domain/tipos'
import { somenteDigitos } from '@/domain/validacao'
import { BotaoIcone, Linha, Lista, Placa } from '@/ui/base'
import { AreaTexto, CampoTexto } from '@/ui/campos'
import { Atalhos } from '../clientes/formularioVeiculo'
import { somarValidade } from './comum'
import type { Mudar } from './useEditor'

const PRAZOS = ['No mesmo dia', '1 dia útil', '2 dias úteis', '3 dias úteis', '5 dias úteis', 'A combinar']
const VALIDADES = ['5', '7', '10', '15', '30']

export function EtapaFinal({ orcamento: o, mudar, irPara }: { orcamento: Orcamento; mudar: Mudar; irPara: (e: number) => void }) {
  const { config } = useDados()
  const pendencias = pendenciasParaEmitir(o)
  const c = o.condicoes
  const condicao = (parte: Partial<CondicoesOrcamento>) => mudar((x) => ({ ...x, condicoes: { ...x.condicoes, ...parte } }))
  const pecas = o.itens.filter((i) => i.tipo === 'peca').length
  const servicos = o.itens.length - pecas

  return (
    <>
      {pendencias.length > 0 ? (
        <Lista className="mb-5 border-alerta/50!">
          {pendencias.map((p) => (
            <Linha key={p.texto} aoTocar={() => irPara(p.etapa)} seta icone={<CircleAlert size={24} className="shrink-0 text-alerta" aria-hidden />} titulo={p.texto} detalhe="Falta para gerar o orçamento" />
          ))}
        </Lista>
      ) : (
        <Lista className="mb-5">
          <Linha titulo={o.cliente!.nome} detalhe="Cliente" fim={<BotaoIcone icone={Pencil} rotulo="Trocar cliente" tamanho={19} className="-my-2 -mr-2" onClick={() => irPara(0)} />} />
          <Linha titulo={nomeDoVeiculo(o.veiculo!)} detalhe="Veículo" fim={<><Placa texto={o.veiculo!.placa} /><BotaoIcone icone={Pencil} rotulo="Trocar veículo" tamanho={19} className="-my-2 -mr-2 -ml-2" onClick={() => irPara(1)} /></>} />
          <Linha titulo={<span className="numeros">{formatarMoeda(o.total)}</span>} detalhe={[pecas && `${pecas} ${pecas === 1 ? 'peça' : 'peças'}`, servicos && `${servicos} ${servicos === 1 ? 'serviço' : 'serviços'}`].filter(Boolean).join(' e ')} fim={<BotaoIcone icone={Pencil} rotulo="Revisar valores" tamanho={19} className="-my-2 -mr-2" onClick={() => irPara(4)} />} />
        </Lista>
      )}
      <div className="grid gap-5">
        <div>
          <CampoTexto
            rotulo="Validade do orçamento"
            valor={c.validadeDias ? String(c.validadeDias) : ''}
            aoMudar={(t) => condicao({ validadeDias: Math.min(Number(somenteDigitos(t).slice(0, 3)), 365) })}
            inputMode="numeric"
            fim={<span className="pr-1 text-sm text-fraca">dias</span>}
            dica={c.validadeDias ? `Vale até ${somarValidade(c.validadeDias)}.` : 'Com 0 dia, o orçamento vence hoje.'}
          />
          <Atalhos rotulo="Validades" opcoes={VALIDADES.map((d) => `${d} dias`)} valor={`${c.validadeDias} dias`} aoEscolher={(v) => condicao({ validadeDias: Number.parseInt(v || `${config.orcamento.validadeDias}`) })} />
        </div>
        <div>
          <CampoTexto rotulo="Prazo estimado do serviço" valor={c.prazo} aoMudar={(prazo) => condicao({ prazo })} autoCapitalize="sentences" />
          <Atalhos rotulo="Prazos" opcoes={PRAZOS} valor={c.prazo} aoEscolher={(prazo) => condicao({ prazo })} />
        </div>
        <AreaTexto rotulo="Condições de pagamento" linhas={1} valor={c.pagamento} aoMudar={(pagamento) => condicao({ pagamento })} dica={config.orcamento.pagamento ? undefined : 'Defina um texto padrão em Configurações para não digitar toda vez.'} />
        <AreaTexto rotulo="Garantia" linhas={1} valor={c.garantia} aoMudar={(garantia) => condicao({ garantia })} />
        <AreaTexto rotulo="Observações para o cliente" opcional linhas={2} valor={c.observacoes} aoMudar={(observacoes) => condicao({ observacoes })} />
      </div>
    </>
  )
}
