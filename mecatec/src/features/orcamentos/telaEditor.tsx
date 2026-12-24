/** Construtor de orçamentos: seis etapas, total sempre à vista e gravação automática. */
import { ArrowRight, CloudAlert, FileImage } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { aquecerCatalogo } from '@/app/catalogo'
import { formatarMoeda } from '@/domain/dinheiro'
import { formatarNumero, pendenciasParaEmitir } from '@/domain/orcamento'
import { formatarItens } from '@/domain/validacao'
import { avisar, avisarErro } from '@/ui/avisos'
import { Botao, BotaoLink, cx, Vazio } from '@/ui/base'
import { Pagina, useVoltar } from '@/ui/layout'
import { BotaoMarca } from '@/ui/botaoMarca'
import { EtapaCliente, EtapaVeiculo } from './etapaCadastro'
import { EtapaFinal } from './etapaFinal'
import { EtapaItens } from './etapaItens'
import { BarraDeEtapas, ETAPAS } from './etapas'
import { EtapaValores } from './etapaValores'
import { type Situacao, useEditor } from './useEditor'

const TEXTO_SITUACAO: Record<Situacao, string> = { novo: '', salvando: 'Salvando', salvo: 'Salvo', erro: 'Não salvo' }

export function TelaEditor() {
  const { orcamento: o, ausente, situacao, mudar, irPara, finalizar, gravar } = useEditor()
  const [ocupado, setOcupado] = useState(false)
  const navegar = useNavigate()
  const sair = useVoltar('/orcamentos')
  useEffect(aquecerCatalogo, [])

  if (ausente)
    return (
      <Pagina titulo="Orçamento" voltar="/orcamentos">
        <Vazio titulo="Orçamento não encontrado" acao={<BotaoLink to="/orcamentos" tom="contorno">Ver orçamentos</BotaoLink>}>
          Ele pode ter sido excluído neste aparelho.
        </Vazio>
      </Pagina>
    )
  if (!o) return null

  async function concluir() {
    const falta = pendenciasParaEmitir(o!)
    if (falta.length) {
      avisar(`${falta[0]!.texto} para gerar o orçamento.`, { tom: 'info' })
      return irPara(falta[0]!.etapa)
    }
    setOcupado(true)
    try {
      const id = await finalizar()
      navegar(`/orcamentos/${id}`, { replace: true })
    } catch (erro) {
      setOcupado(false)
      avisarErro('Não foi possível finalizar o orçamento.', erro)
    }
  }

  const props = { orcamento: o, mudar, irPara }
  return (
    <Pagina
      titulo={
        <span className="flex items-baseline gap-2">
          <span className="truncate">{o.numero || o.demonstracao ? `Orçamento ${formatarNumero(o.numero, o.demonstracao)}` : 'Novo orçamento'}</span>
        </span>
      }
      aoVoltar={() => void gravar().then(sair)}
      acao={
        <span role="status" className={situacao === 'erro' ? 'flex items-center gap-1.5 pr-3 text-sm font-semibold text-erro' : 'pr-3 text-xs text-fraca'}>
          {situacao === 'erro' && <CloudAlert size={18} aria-hidden />}
          {TEXTO_SITUACAO[situacao]}
        </span>
      }
      fixo={<BarraDeEtapas orcamento={o} irPara={irPara} />}
      rodape={
        o.etapa === 5 ? (
          <BotaoMarca baixo icone={FileImage} ocupado={ocupado} detalhe={`Gera a imagem PNG · ${formatarMoeda(o.total)}`} onClick={() => void concluir()}>
            {ocupado ? 'FINALIZANDO' : 'FINALIZAR ORÇAMENTO'}
          </BotaoMarca>
        ) : (
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-fraca">{o.itens.length ? `Total · ${formatarItens(o.itens.length)}` : 'Total'}</p>
              <p className={cx('truncate font-display tabular-nums leading-tight font-semibold', formatarMoeda(o.total).length > 11 ? 'text-lg' : 'text-xl')} data-teste="total-corrente">
                {formatarMoeda(o.total)}
              </p>
            </div>
            <Botao className="min-w-32" onClick={() => irPara(o.etapa + 1)}>
              {ETAPAS[o.etapa + 1]}
              <ArrowRight size={20} aria-hidden />
            </Botao>
          </div>
        )
      }
    >
      <div key={o.etapa} className="entra">
        {o.etapa === 0 && <EtapaCliente {...props} />}
        {o.etapa === 1 && <EtapaVeiculo {...props} />}
        {o.etapa === 2 && <EtapaItens key="peca" orcamento={o} tipo="peca" mudar={mudar} />}
        {o.etapa === 3 && <EtapaItens key="servico" orcamento={o} tipo="servico" mudar={mudar} />}
        {o.etapa === 4 && <EtapaValores {...props} />}
        {o.etapa === 5 && <EtapaFinal {...props} />}
      </div>
    </Pagina>
  )
}
