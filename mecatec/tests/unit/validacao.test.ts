import { describe, expect, it } from 'vitest'
import { EMPRESA_INICIAL } from '@/config/empresa'
import * as v from '@/domain/validacao'

describe('documentos', () => {
  it('valida CNPJ numérico e alfanumérico', () => {
    expect(v.cnpjValido('11.222.333/0001-81')).toBe(true)
    expect(v.cnpjValido('11.222.333/0001-82')).toBe(false)
    expect(v.cnpjValido('12.ABC.345/01DE-35')).toBe(true) // exemplo oficial da Receita Federal
    expect(v.cnpjValido('12.ABC.345/01DE-36')).toBe(false)
    expect(v.cnpjValido('00000000000000')).toBe(false)
  })
  it('valida CPF', () => {
    expect(v.cpfValido('529.982.247-25')).toBe(true)
    expect(v.cpfValido('529.982.247-24')).toBe(false)
    expect(v.cpfValido('111.111.111-11')).toBe(false)
  })
  it('formata conforme o tamanho', () => {
    expect(v.formatarDocumento('52998224725')).toBe('529.982.247-25')
    expect(v.formatarDocumento('11222333000181')).toBe('11.222.333/0001-81')
    expect(v.formatarDocumento('12abc34501de35')).toBe('12.ABC.345/01DE-35')
    expect(v.formatarCpf('5299')).toBe('529.9')
    expect(v.formatarCnpj('112')).toBe('11.2')
  })
  it('o cadastro inicial da empresa é consistente e não contém CPF', () => {
    expect(v.cnpjValido(EMPRESA_INICIAL.cnpj)).toBe(true)
    expect(v.telefoneValido(EMPRESA_INICIAL.whatsapp)).toBe(true)
    expect(v.formatarTelefone(EMPRESA_INICIAL.whatsapp)).toBe('(33) 99942-2127')
    expect(JSON.stringify(EMPRESA_INICIAL)).not.toMatch(/\d{3}\.\d{3}\.\d{3}-\d{2}/)
    expect(EMPRESA_INICIAL.nomeFantasiaOficial).toBe(false)
  })
})

describe('contato, placa e datas', () => {
  it('telefone', () => {
    expect(v.formatarTelefone('3337311234')).toBe('(33) 3731-1234')
    expect(v.formatarTelefone('+55 33 99999-0000')).toBe('(33) 99999-0000')
    expect(v.formatarTelefone('33')).toBe('(33')
    expect(v.telefoneValido('339')).toBe(false)
    expect(v.linkWhatsApp('(33) 99999-0000', 'Olá, tudo bem?')).toBe('https://wa.me/5533999990000?text=Ol%C3%A1%2C%20tudo%20bem%3F')
  })
  it('placa', () => {
    expect(v.tipoDePlaca('abc1d23')).toBe('mercosul')
    expect(v.formatarPlaca('abc 1234')).toBe('ABC-1234')
    expect(v.tipoDePlaca('AB123CD')).toBeNull()
  })
  it('datas', () => {
    expect(v.somarDias('2026-12-23', 10)).toBe('2027-01-02')
    expect(v.somarDias('2028-02-28', 1)).toBe('2028-02-29')
    expect(v.formatarData('2026-12-23')).toBe('23/12/2026')
    expect(v.somarMeses('2026-12', 1)).toBe('2027-01')
    expect(v.formatarMes('2026-03')).toBe('março de 2026')
    expect(v.formatarDuracao(90)).toBe('1\u00a0h 30\u00a0min')
  })
  it('endereço', () => {
    expect(v.linhasDoEndereco(EMPRESA_INICIAL.endereco)).toEqual(['RUA FLORIANO PEIXOTO, 611, CENTRO', 'ARACUAI/MG · CEP 39600-144'])
  })
})
