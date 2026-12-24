/** Cópia de segurança: gerar, guardar fora do aparelho e restaurar. */
import { ArchiveRestore, CircleAlert, DatabaseBackup, Share2, Undo2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useConsulta } from '@/app/dados'
import { type Backup, copiaAnterior, desfazerRestauracao, ErroDeBackup, gerarArquivo, lerArquivo, type ModoRestauracao, registrarBackup, restaurar, resumir, SenhaNecessaria, ultimoBackup } from '@/data/backup'
import { baixarArquivos, compartilharArquivos, podeCompartilhar } from '@/documento/compartilhar'
import { formatarNumero } from '@/domain/orcamento'
import { formatarInstante } from '@/domain/validacao'
import { avisar, avisarErro, confirmar } from '@/ui/avisos'
import { Aviso, Botao, Secao } from '@/ui/base'
import { CampoTexto, Chave, Opcao } from '@/ui/campos'
import { Folha } from '@/ui/folha'
import { Pagina } from '@/ui/layout'

const tamanho = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`)

export function TelaBackup() {
  const ultimo = useConsulta('ultimo-backup', ultimoBackup)
  const anterior = useConsulta('copia-anterior', copiaAnterior)
  const [proteger, setProteger] = useState(false)
  const [senha, setSenha] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [entrada, setEntrada] = useState<{ texto: string; backup?: Backup } | null>(null)
  const seletor = useRef<HTMLInputElement>(null)
  const navegar = useNavigate()
  const senhaCurta = proteger && senha.length < 6

  async function preparar() {
    setOcupado(true)
    try {
      setArquivo(await gerarArquivo(proteger ? senha : ''))
    } catch (erro) {
      avisarErro('Não foi possível gerar a cópia.', erro)
    }
    setOcupado(false)
  }

  async function guardar() {
    try {
      if (podeCompartilhar([arquivo!])) {
        if ((await compartilharArquivos([arquivo!])) !== 'concluido') return
      } else baixarArquivos([arquivo!])
      await registrarBackup()
      setArquivo(null)
      avisar('Cópia de segurança registrada.')
    } catch (erro) {
      console.error(erro)
      baixarArquivos([arquivo!])
      await registrarBackup()
    }
  }

  async function abrir(texto: string, senhaDoArquivo = '') {
    try {
      setEntrada({ texto, backup: await lerArquivo(texto, senhaDoArquivo) })
      return true
    } catch (erro) {
      if (erro instanceof SenhaNecessaria) setEntrada({ texto })
      else avisarErro(erro instanceof ErroDeBackup ? erro.message : 'Não foi possível ler este arquivo.', erro)
      return false
    }
  }

  return (
    <Pagina titulo="Cópia de segurança" voltar="/configuracoes">
      <Aviso tom={ultimo ? 'info' : 'alerta'} icone={ultimo ? DatabaseBackup : CircleAlert}>
        {ultimo ? <>Última cópia: <strong className="text-tinta">{formatarInstante(ultimo)}</strong>.</> : <strong className="text-tinta">Nenhuma cópia feita ainda.</strong>} Os dados ficam só neste aparelho. Guarde uma cópia no iCloud Drive ou no e-mail toda semana.
      </Aviso>

      <Secao titulo="Fazer cópia">
        <div className="chapa grid gap-4 p-4">
          <Chave titulo="Proteger com senha" detalhe="Recomendado se o arquivo for sair do iPhone. Sem a senha, ele não abre." ligada={proteger} aoMudar={(v) => { setProteger(v); setArquivo(null) }} />
          {proteger && <CampoTexto rotulo="Senha do arquivo" valor={senha} aoMudar={(v) => { setSenha(v); setArquivo(null) }} type="password" autoComplete="new-password" erro={senha && senhaCurta && 'Use ao menos 6 caracteres.'} dica="Anote em lugar seguro: não há como recuperar." />}
          {arquivo ? (
            <div className="grid gap-2.5">
              <p className="text-sm text-suave">
                Cópia pronta: <strong className="break-all text-tinta">{arquivo.name}</strong> ({tamanho(arquivo.size)}).
              </p>
              <Botao largo icone={Share2} onClick={() => void guardar()}>
                Guardar arquivo
              </Botao>
              <p className="text-xs text-fraca">No iPhone, escolha “Salvar em Arquivos” e a pasta iCloud Drive.</p>
            </div>
          ) : (
            <Botao largo icone={DatabaseBackup} ocupado={ocupado} disabled={senhaCurta} onClick={() => void preparar()}>
              Gerar cópia
            </Botao>
          )}
        </div>
      </Secao>

      <Secao titulo="Restaurar">
        <div className="grid gap-2.5">
          <Botao tom="contorno" largo icone={ArchiveRestore} onClick={() => seletor.current?.click()}>
            Abrir arquivo de cópia
          </Botao>
          {anterior && (
            <Botao
              tom="contorno"
              largo
              icone={Undo2}
              onClick={async () => {
                if (!(await confirmar({ titulo: 'Voltar aos dados de antes?', texto: `Recupera tudo como estava antes da restauração de ${formatarInstante(anterior.em)}.`, confirmar: 'Voltar aos dados anteriores' }))) return
                try {
                  if (await desfazerRestauracao()) avisar('Dados anteriores recuperados.')
                } catch (erro) {
                  avisarErro('Não foi possível recuperar.', erro)
                }
              }}
            >
              Desfazer última restauração
            </Botao>
          )}
        </div>
        <input
          ref={seletor}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label="Arquivo de cópia de segurança"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) void f.text().then((t) => abrir(t), (erro) => avisarErro('O arquivo não pôde ser lido. Se ele está no iCloud, baixe-o antes no aplicativo Arquivos.', erro))
          }}
        />
      </Secao>
      {entrada && !entrada.backup && <FolhaSenha aoFechar={() => setEntrada((x) => (x?.backup ? x : null))} aoEnviar={(s) => abrir(entrada.texto, s)} />}
      {entrada?.backup && (
        <FolhaRestaurar
          backup={entrada.backup}
          aoFechar={() => setEntrada(null)}
          aoConcluir={() => navegar('/')}
        />
      )}
    </Pagina>
  )
}

function FolhaSenha({ aoEnviar, aoFechar }: { aoEnviar: (senha: string) => Promise<boolean>; aoFechar: () => void }) {
  const [senha, setSenha] = useState('')
  const [ocupado, setOcupado] = useState(false)
  return (
    <Folha
      titulo="Arquivo protegido"
      aoFechar={aoFechar}
      rodape={
        <Botao
          largo
          ocupado={ocupado}
          disabled={!senha}
          onClick={() => {
            setOcupado(true)
            void aoEnviar(senha).finally(() => setOcupado(false))
          }}
        >
          Abrir arquivo
        </Botao>
      }
    >
      <CampoTexto rotulo="Senha do arquivo" valor={senha} aoMudar={setSenha} type="password" autoComplete="off" data-foco="" />
    </Folha>
  )
}

const NOMES = { clientes: 'clientes', veiculos: 'veículos', orcamentos: 'orçamentos', pecas: 'peças', servicos: 'serviços', fornecedores: 'fornecedores', fotos: 'fotos' } as const

function FolhaRestaurar({ backup, aoFechar, aoConcluir }: { backup: Backup; aoFechar: () => void; aoConcluir: () => void }) {
  const [modo, setModo] = useState<ModoRestauracao>('mesclar')
  const [ocupado, setOcupado] = useState(false)
  const r = resumir(backup)
  return (
    <Folha
      titulo="Restaurar cópia"
      aoFechar={aoFechar}
      rodape={(fechar) => (
        <Botao
          largo
          ocupado={ocupado}
          tom={modo === 'substituir' ? 'perigo' : 'acao'}
          onClick={async () => {
            setOcupado(true)
            try {
              const { gravados, numerosRepetidos } = await restaurar(backup, modo)
              fechar()
              avisar(`Cópia restaurada: ${gravados} registros.`)
              if (numerosRepetidos.length) avisar(`Números usados em mais de um orçamento: ${numerosRepetidos.map((n) => formatarNumero(n)).join(', ')}.`, { tom: 'info' })
              aoConcluir()
            } catch (erro) {
              setOcupado(false)
              avisarErro('A restauração falhou e nada foi alterado.', erro)
            }
          }}
        >
          {modo === 'substituir' ? 'Substituir tudo' : 'Juntar aos dados atuais'}
        </Botao>
      )}
    >
      <p className="text-sm text-suave">Cópia de {formatarInstante(r.geradoEm)}, com:</p>
      <ul className="tabular-nums mt-2 mb-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        {(Object.keys(NOMES) as (keyof typeof NOMES)[]).map((k) => (
          <li key={k} className="flex justify-between gap-2 border-b border-linha py-1.5">
            <span className="text-fraca first-letter:uppercase">{NOMES[k]}</span>
            <strong>{r[k]}</strong>
          </li>
        ))}
      </ul>
      <div role="radiogroup" aria-label="Como restaurar" className="grid gap-2">
        <Opcao marcada={modo === 'mesclar'} aoTocar={() => setModo('mesclar')} titulo="Juntar" detalhe="Acrescenta o que falta. Quando o registro existe nos dois lados, fica o mais recente." />
        <Opcao marcada={modo === 'substituir'} aoTocar={() => setModo('substituir')} titulo="Substituir tudo" detalhe="Os dados atuais dão lugar aos da cópia. Dá para desfazer em seguida." />
      </div>
    </Folha>
  )
}
