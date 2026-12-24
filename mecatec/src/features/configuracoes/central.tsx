/** Menu de configurações, instalação e informações do aplicativo. */
import { Building2, CircleCheck, CircleDashed, DatabaseBackup, FileText, Info, Layers, Lock, Palette, RefreshCw, Smartphone, Tag, Truck, WifiOff } from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'
import { procurarAtualizacao, prontoSemInternet } from '@/app/atualizacao'
import { useConsulta, useDados } from '@/app/dados'
import { estaInstalado } from '@/app/instalacao'
import logotipo from '@/assets/brand/principal-assinatura-metalico.svg'
import simbolo from '@/assets/brand/simbolo-metalico.svg'
import { VERSAO_CATALOGO } from '@/catalogo/versao'
import { ultimoBackup } from '@/data/backup'
import { lerBloqueio } from '@/data/bloqueio'
import { formatarPercentual } from '@/domain/dinheiro'
import { formatarCnpj, formatarData } from '@/domain/validacao'
import { avisar } from '@/ui/avisos'
import { Botao, Linha, Lista, Secao, Selo } from '@/ui/base'
import { Pagina } from '@/ui/layout'
import { PassosDeInstalacao } from '../instalacao/passos'

export function TelaConfiguracoes() {
  const { config, categorias, fornecedores } = useDados()
  const bloqueio = useConsulta('bloqueio', lerBloqueio)
  const copia = useConsulta('ultimo-backup', ultimoBackup)
  const { orcamento, precos } = config
  const item = (para: string, Icone: typeof Info, titulo: string, detalhe: ReactNode) => <Linha key={para} para={`/configuracoes/${para}`} icone={<Selo><Icone size={22} strokeWidth={1.9} aria-hidden /></Selo>} titulo={titulo} detalhe={detalhe} />
  return (
    <Pagina titulo="Configurações" voltar="/">
      <Lista>
        {item('empresa', Building2, 'Dados da empresa', `CNPJ ${formatarCnpj(config.empresa.cnpj)}`)}
        {item('orcamento', FileText, 'Padrões do orçamento', `Validade de ${orcamento.validadeDias} dias${orcamento.pagamento && orcamento.garantia ? '' : ' · falta definir pagamento ou garantia'}`)}
        {item('precos', Tag, 'Preços e margem', precos.margem === null ? 'Margem sugerida não definida' : `${formatarPercentual(precos.margem)} ${precos.modo === 'markup' ? 'sobre o custo' : 'sobre a venda'}`)}
        {item('aparencia', Palette, 'Aparência', 'Logotipo, cores e fundo do orçamento')}
      </Lista>
      <Secao titulo="Catálogo">
        <Lista>
          {item('categorias', Layers, 'Categorias', `${categorias.filter((c) => c.tipo === 'peca').length} de peças e ${categorias.filter((c) => c.tipo === 'servico').length} de serviços`)}
          {item('fornecedores', Truck, 'Fornecedores', fornecedores.length ? `${fornecedores.length} cadastrados` : 'Nenhum cadastrado')}
        </Lista>
      </Secao>
      <Secao titulo="Aparelho e dados">
        <Lista>
          {item('backup', DatabaseBackup, 'Cópia de segurança', copia ? `Última em ${formatarData(copia)}` : 'Nenhuma cópia feita ainda')}
          {item('seguranca', Lock, 'Proteção de acesso', bloqueio ? 'Senha ativada' : 'Sem senha')}
          {item('instalar', Smartphone, 'Instalar no iPhone', estaInstalado() ? 'Já instalado neste aparelho' : 'Colocar na Tela de Início')}
          {item('sobre', Info, 'Sobre o aplicativo', `Versão ${__VERSAO_APP__}`)}
        </Lista>
      </Secao>
    </Pagina>
  )
}

export function TelaInstalar() {
  return (
    <Pagina titulo="Instalar no iPhone" voltar="/configuracoes">
      <PassosDeInstalacao />
    </Pagina>
  )
}

const PALETA = [
  { nome: 'Preto profundo', cor: '#08090B' },
  { nome: 'Grafite', cor: '#17191D' },
  { nome: 'Prata metálico', cor: '#C7CBD0' },
  { nome: 'Prata claro', cor: '#E8EAED' },
  { nome: 'Dourado champanhe', cor: '#C6A66A' },
  { nome: 'Dourado escuro', cor: '#927343' },
]

const RESPOSTAS = { atual: 'Você já está na versão mais recente.', 'sem-conexao': 'Sem conexão agora. Tente mais tarde.', indisponivel: 'A atualização automática não está disponível neste endereço.' }

export function TelaSobre() {
  const [protegido, setProtegido] = useState<boolean | null>(null)
  const [uso, setUso] = useState('')
  const [procurando, setProcurando] = useState(false)
  useEffect(() => {
    void navigator.storage?.persisted?.().then(setProtegido)
    void navigator.storage?.estimate?.().then((e) => e.usage && setUso(`${(e.usage / 1_000_000).toFixed(1).replace('.', ',')} MB`))
  }, [])
  const estado = (ok: boolean | null, titulo: string, sim: string, nao: string) => (
    <Linha icone={ok ? <CircleCheck size={24} className="shrink-0 text-ok" aria-hidden /> : <CircleDashed size={24} className="shrink-0 text-fraca" aria-hidden />} titulo={titulo} detalhe={ok ? sim : nao} />
  )
  return (
    <Pagina titulo="Sobre o aplicativo" voltar="/configuracoes">
      <div className="chapa grid justify-items-center gap-2 px-6 py-8 text-center">
        <img src={logotipo} alt="MECATEC" width={926} height={398} className="h-auto w-full max-w-72" />
        <p className="mt-2 text-sm text-fraca">Sistema de orçamentos automotivos</p>
        <p className="text-sm text-fraca tabular-nums">
          Versão {__VERSAO_APP__} · catálogo {VERSAO_CATALOGO}
        </p>
      </div>
      <Botao
        tom="contorno"
        largo
        icone={RefreshCw}
        ocupado={procurando}
        className="mt-3"
        onClick={async () => {
          setProcurando(true)
          const r = await procurarAtualizacao()
          setProcurando(false)
          if (r !== 'encontrada') avisar(RESPOSTAS[r], { tom: 'info' })
        }}
      >
        Procurar atualização
      </Botao>
      <Secao titulo="Funcionamento">
        <Lista>
          {estado(prontoSemInternet(), 'Uso sem internet', 'Pronto: abre e cria orçamentos sem conexão.', 'Ainda não está pronto. Abra uma vez com internet e espere alguns segundos.')}
          {estado(protegido, 'Armazenamento protegido', 'O sistema não apaga os dados sozinho para liberar espaço.', 'O sistema ainda não garantiu o espaço. Instalar na Tela de Início ajuda.')}
          <Linha icone={<WifiOff size={24} className="shrink-0 text-fraca" aria-hidden />} titulo="Seus dados ficam aqui" detalhe={`Clientes, valores e orçamentos não são enviados a nenhum servidor${uso ? `. Espaço usado: ${uso}` : ''}.`} />
        </Lista>
      </Secao>
      <Secao titulo="Identidade visual">
        <div className="chapa p-4">
          <div className="mb-4 flex items-center gap-4">
            <img src={simbolo} alt="Símbolo MECATEC" width={240} height={120} className="h-auto w-20" />
            <p className="text-sm text-fraca">Símbolo e paleta oficial. Toque em uma cor para copiar o código.</p>
          </div>
          <ul className="grid grid-cols-3 gap-2.5">
            {PALETA.map(({ nome, cor }) => (
              <li key={cor}>
                <button type="button" onClick={() => navigator.clipboard.writeText(cor).then(() => avisar(`${cor} copiado.`), () => avisar(cor, { tom: 'info' }))} className="w-full text-left text-xs">
                  <span className="mb-1.5 block h-12 rounded-sm border border-linha2" style={{ background: cor }} aria-hidden />
                  <span className="block font-medium">{nome}</span>
                  <span className="numeros block text-fraca">{cor}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Secao>
    </Pagina>
  )
}
