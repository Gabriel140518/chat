/**
 * Gera o documento FICTÍCIO usado para testar a importação, em PDF e em imagem.
 * Uso: node tests/e2e/documentos/gerar.mjs
 */
import path from 'node:path'
import { chromium } from '@playwright/test'

const campo = (nome, valor) => `<div><b>${nome}</b><p>${valor}</p></div>`
const html = `<!doctype html><meta charset="utf-8"><style>
  body { font: 17px Arial, sans-serif; margin: 40px 50px; color: #111; width: 700px }
  h1 { font-size: 26px; margin: 0 0 26px } h2 { font-size: 19px; border-bottom: 1px solid #999; margin: 26px 0 12px; padding-bottom: 5px }
  section { display: grid; grid-template-columns: 1.15fr 1.4fr .8fr; gap: 14px 20px } b { font-size: 14px } p { margin: 4px 0 0 }
  small { display: block; margin-top: 40px; color: #a00 }
</style>
<h1>Certificado da Condição de<br>Microempreendedor Individual</h1>
<h2>Empresário(a)</h2>
<section>${campo('Nome Civil', 'FULANO DE TAL EXEMPLO')}<span></span>${campo('CPF', '529.982.247-25')}</section>
<section style="margin-top:14px">${campo('CNPJ', '11.222.333/0001-81')}${campo('Data de Abertura', '09/12/2020')}</section>
<section style="margin-top:14px;grid-template-columns:1fr">${campo('Nome Empresarial', '11.222.333 FULANO DE TAL EXEMPLO')}</section>
<section style="margin-top:14px">${campo('Situação Cadastral Vigente', 'ATIVA')}${campo('Data da Situação Cadastral', '09/12/2020')}</section>
<h2>Endereço Comercial</h2>
<section>${campo('CEP', '30130-000')}${campo('Logradouro', 'AVENIDA DO EXEMPLO')}${campo('Número', '1500')}${campo('Bairro', 'VILA NOVA')}${campo('Município', 'BELO HORIZONTE')}${campo('UF', 'MG')}</section>
<small>DOCUMENTO FICTÍCIO, FEITO PARA TESTE DO APLICATIVO. SEM VALOR.</small>`

const navegador = await chromium.launch()
const pagina = await navegador.newPage({ viewport: { width: 800, height: 760 }, deviceScaleFactor: 1.5 })
await pagina.setContent(html)
const pasta = import.meta.dirname
await pagina.pdf({ path: path.join(pasta, 'ccmei-ficticio.pdf'), format: 'A4' })
await pagina.screenshot({ path: path.join(pasta, 'ccmei-ficticio.png') })
await navegador.close()
