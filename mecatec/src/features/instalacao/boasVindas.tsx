/** Primeira abertura: instalar no iPhone e confirmar os dados oficiais da empresa. */
import { ArrowRight, Pencil } from 'lucide-react'
import { useState } from 'react'
import { useDados } from '@/app/dados'
import { estaInstalado } from '@/app/instalacao'
import logotipo from '@/assets/brand/principal-assinatura-metalico.svg'
import { atualizarConfiguracoes } from '@/data/repositorio'
import { ehIOS } from '@/documento/compartilhar'
import type { DadosImportados } from '@/domain/documentoEmpresa'
import { formatarCnpj, formatarTelefone, linhasDoEndereco } from '@/domain/validacao'
import { avisar, avisarErro } from '@/ui/avisos'
import { Botao } from '@/ui/base'
import { irParaErro } from '@/ui/campos'
import { BotaoMarca } from '@/ui/botaoMarca'
import { aplicarImportacao, AvisosDaImportacao, CamposDaEmpresa, errosDaEmpresa, ImportarDocumento } from '../configuracoes/empresa'
import { PassosDeInstalacao } from './passos'

export function BoasVindas() {
  const { config } = useDados()
  const [passo, setPasso] = useState<'instalar' | 'empresa'>(ehIOS() && !estaInstalado() ? 'instalar' : 'empresa')
  const [e, setE] = useState(config.empresa)
  const [editando, setEditando] = useState(!config.empresa.cnpj)
  const [importado, setImportado] = useState<DadosImportados | null>(null)
  const [tentou, setTentou] = useState(false)

  async function concluir() {
    setTentou(true)
    if (Object.values(errosDaEmpresa(e)).some(Boolean)) {
      setEditando(true)
      irParaErro()
      return avisar('Há campos para corrigir.', { tom: 'erro' })
    }
    const agora = new Date().toISOString()
    await atualizarConfiguracoes((c) => ({ ...c, empresa: { ...e, confirmadaEm: agora }, configuradoEm: agora })).catch((erro) => avisarErro('Não foi possível salvar.', erro))
  }

  const linha = (nome: string, valor: string) =>
    valor && (
      <div>
        <dt className="text-xs text-fraca">{nome}</dt>
        <dd className="mt-0.5 font-medium break-words">{valor}</dd>
      </div>
    )

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-5 pt-[calc(var(--seguro-topo)+1.5rem)] pb-[calc(var(--seguro-base)+2rem)]">
      <img src={logotipo} alt="MECATEC Gustavo Cardoso" width={926} height={398} className="surge mx-auto h-auto w-[min(76vw,300px)]" />
      {passo === 'instalar' ? (
        <div className="entra mt-6">
          <h1 className="text-center font-display text-xl font-semibold">Instale o MECATEC no iPhone</h1>
          <p className="mt-2 mb-5 text-center text-suave">São quatro passos, uma única vez.</p>
          <PassosDeInstalacao />
          <Botao tom="texto" largo className="mt-3" onClick={() => setPasso('empresa')}>
            Usar no navegador por enquanto
          </Botao>
        </div>
      ) : (
        <div className="entra mt-6">
          <h1 className="text-center font-display text-xl font-semibold">Confira os dados da empresa</h1>
          <p className="mt-2 mb-5 text-center text-suave">{e.origem ? `Vieram do ${e.origem} e do telefone informado. Eles aparecem no cabeçalho de todo orçamento.` : 'Eles aparecem no cabeçalho de todo orçamento. Importe o CCMEI ou preencha abaixo.'}</p>
          {importado && (
            <div className="mb-4">
              <AvisosDaImportacao avisos={importado.avisos} documento={importado.documento} />
            </div>
          )}
          {editando ? (
            <CamposDaEmpresa empresa={e} aoMudar={setE} mostrarErros={tentou} />
          ) : (
            <div className="chapa p-4">
              <dl className="grid gap-3">
                {linha('Nome empresarial', e.nomeEmpresarial)}
                {linha('CNPJ', formatarCnpj(e.cnpj))}
                {linha(e.nomeFantasiaOficial ? 'Nome fantasia' : 'Marca', e.nomeFantasia)}
                {linha('Endereço', linhasDoEndereco(e.endereco).join(', '))}
                {linha('Telefone e WhatsApp', [...new Set([e.whatsapp, e.telefone].filter(Boolean))].map(formatarTelefone).join(' e '))}
                {linha('E-mail', e.email)}
              </dl>
              <Botao tom="contorno" largo tamanho="p" icone={Pencil} className="mt-4" onClick={() => setEditando(true)}>
                Corrigir
              </Botao>
            </div>
          )}
          <div className="mt-5">
            <BotaoMarca baixo icone={ArrowRight} onClick={() => void concluir()}>
              ESTÁ TUDO CERTO
            </BotaoMarca>
          </div>
          <div className="mt-6">
            <ImportarDocumento
              aoImportar={(d) => {
                setImportado(d)
                setE((x) => aplicarImportacao(x, d))
                setEditando(true)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        </div>
      )}
    </main>
  )
}
