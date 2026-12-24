import { describe, expect, it } from 'vitest'
import { interpretarPalavras, interpretarTexto, type Palavra } from '@/domain/documentoEmpresa'

// Documentos fictícios, no mesmo desenho dos oficiais.
const linha = (y: number, ...partes: [number, string][]): Palavra[] =>
  partes.flatMap(([x, texto]) => {
    let cursor = x
    return texto.split(' ').map((t) => {
      const p = { texto: t, x0: cursor, x1: cursor + t.length * 10, y0: y, y1: y + 18 }
      cursor = p.x1 + 6
      return p
    })
  })

const CCMEI: Palavra[] = [
  ...linha(0, [170, 'Certificado da Condição de']),
  ...linha(30, [170, 'Microempreendedor Individual']),
  ...linha(100, [120, 'Empresário(a)']),
  ...linha(140, [126, 'Nome Civil'], [880, 'CPF']),
  ...linha(165, [126, 'FULANO DE TAL EXEMPLO'], [880, '529.982.247-25']),
  ...linha(230, [126, 'CNPJ'], [690, 'Data de Abertura']),
  ...linha(255, [126, '11.222.333/0001-81'], [690, '09/12/2020']),
  ...linha(300, [126, 'Nome Empresarial']),
  ...linha(325, [126, '11.222.333 FULANO DE TAL EXEMPLO']),
  ...linha(360, [126, 'Situação Cadastral Vigente'], [660, 'Data da Situação Cadastral']),
  ...linha(385, [126, 'ATIVA'], [660, '09/12/2020']),
  ...linha(440, [120, 'Endereço Comercial']),
  ...linha(480, [126, 'CEP'], [448, 'Logradouro'], [875, 'Número']),
  ...linha(505, [126, '30130-000'], [448, 'AVENIDA DO EXEMPLO'], [875, '1500']),
  ...linha(540, [126, 'Bairro'], [448, 'Munícipio'], [875, 'UF']),
  ...linha(565, [126, 'VILA NOVA'], [448, 'BELO HORIZONTE'], [875, 'MG']),
]

const ESPERADO = {
  documento: 'CCMEI', cnpj: '11.222.333/0001-81', nomeEmpresarial: '11.222.333 FULANO DE TAL EXEMPLO', situacao: 'ATIVA',
  cep: '30130000', logradouro: 'AVENIDA DO EXEMPLO', numero: '1500', bairro: 'VILA NOVA', cidade: 'BELO HORIZONTE', uf: 'MG',
}

describe('leitura do CCMEI', () => {
  it('usa as colunas para separar bairro e município compostos', () => {
    const r = interpretarPalavras(CCMEI)
    expect(r).toMatchObject(ESPERADO)
    expect(r.nomeFantasia).toBeUndefined()
    expect(r.avisos).toEqual(['O documento não traz nome fantasia registrado.'])
  })
  it('descarta o CPF do titular', () => {
    expect(JSON.stringify(interpretarPalavras(CCMEI))).not.toMatch(/529\.?982/)
  })
  it('aceita pequenas inclinações e tamanhos de letra diferentes', () => {
    const torto = CCMEI.map((p) => ({ ...p, y0: p.y0 + p.x0 * 0.004, y1: p.y1 + p.x0 * 0.004 }))
    expect(interpretarPalavras(torto)).toMatchObject(ESPERADO)
  })
  it('entende o texto colado em linhas', () => {
    const texto = 'Certificado da Condição de\nMicroempreendedor Individual\nCNPJ\n11.222.333/0001-81\nNome Empresarial\n11.222.333 FULANO DE TAL EXEMPLO\nSituação Cadastral Vigente Data da Situação Cadastral\nATIVA 09/12/2020\nCEP Logradouro Número\n30130-000 AVENIDA DO EXEMPLO 1500\nBairro\nVILA NOVA\nMunicípio\nBELO HORIZONTE\nUF\nMG'
    expect(interpretarTexto(texto)).toMatchObject(ESPERADO)
  })
})

describe('leitura do comprovante do CNPJ', () => {
  it('lê nome fantasia, contato e avisa sobre situação irregular', () => {
    const r = interpretarPalavras([
      ...linha(0, [10, 'REPÚBLICA FEDERATIVA DO BRASIL']),
      ...linha(20, [10, 'CADASTRO NACIONAL DA PESSOA JURÍDICA']),
      ...linha(50, [10, 'NÚMERO DE INSCRIÇÃO'], [600, 'DATA DE ABERTURA']),
      ...linha(70, [10, '11.222.333/0001-81'], [600, '09/12/2020']),
      ...linha(100, [10, 'NOME EMPRESARIAL']),
      ...linha(120, [10, '11.222.333 FULANO DE TAL EXEMPLO']),
      ...linha(150, [10, 'TÍTULO DO ESTABELECIMENTO (NOME DE FANTASIA)'], [800, 'PORTE']),
      ...linha(170, [10, 'OFICINA EXEMPLO'], [800, 'ME']),
      ...linha(200, [10, 'LOGRADOURO'], [500, 'NÚMERO'], [650, 'COMPLEMENTO']),
      ...linha(220, [10, 'R DAS FLORES'], [500, '10'], [650, '********']),
      ...linha(250, [10, 'CEP'], [200, 'BAIRRO/DISTRITO'], [500, 'MUNICÍPIO'], [800, 'UF']),
      ...linha(270, [10, '30.130-000'], [200, 'SANTA EFIGENIA'], [500, 'BELO HORIZONTE'], [800, 'MG']),
      ...linha(300, [10, 'ENDEREÇO ELETRÔNICO'], [500, 'TELEFONE']),
      ...linha(320, [10, 'CONTATO@EXEMPLO.COM.BR'], [500, '(31) 3222-1234']),
      ...linha(350, [10, 'SITUAÇÃO CADASTRAL'], [500, 'DATA DA SITUAÇÃO CADASTRAL']),
      ...linha(370, [10, 'BAIXADA'], [500, '01/01/2024']),
    ])
    expect(r).toMatchObject({ documento: 'Comprovante do CNPJ', nomeFantasia: 'OFICINA EXEMPLO', logradouro: 'R DAS FLORES', numero: '10', bairro: 'SANTA EFIGENIA', cidade: 'BELO HORIZONTE', cep: '30130000', email: 'contato@exemplo.com.br', telefone: '3132221234' })
    expect(r.complemento).toBeUndefined()
    expect(r.avisos).toEqual(['Situação cadastral informada: BAIXADA.'])
  })
  it('avisa quando o CNPJ lido tem dígito errado', () => {
    expect(interpretarTexto('CNPJ\n11.222.333/0001-80').avisos.join()).toMatch(/não conferem/)
  })
})
