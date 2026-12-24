# MECATEC: sistema de orçamentos automotivos

Aplicativo para iPhone que monta o orçamento da oficina e entrega uma imagem pronta para o WhatsApp. Funciona sem internet e guarda os dados no próprio aparelho.

<p>
  <img src="docs/telas/painel.png" width="230" alt="Painel com o botão Novo orçamento, atalhos e indicadores do mês">
  <img src="docs/telas/etapa-pecas.png" width="230" alt="Etapa de peças do construtor de orçamentos">
  <img src="docs/telas/orcamento.png" width="230" alt="Orçamento em imagem, com dados de demonstração">
</p>

- [Instalar e usar no iPhone](docs/instalar-no-iphone.md)
- [Identidade visual](docs/identidade-visual.md)

## Colocar no ar

1. No GitHub, abra **Settings**, **Pages** e, em **Source**, escolha **GitHub Actions**. É feito uma única vez.
2. Junte o pull request à branch `main`.
3. Acompanhe a execução "MECATEC" na aba **Actions**. Quando terminar, o aplicativo estará em `https://gabriel140518.github.io/chat/`.

Cada alteração em `main` passa pelos testes e só então é publicada. Quem já instalou recebe o aviso "Nova versão pronta para usar" e escolhe quando atualizar.

## O que a oficina precisa definir

O aplicativo não inventa informação comercial. Estes campos começam em branco ou com um valor inicial:

| O quê | Onde | Situação inicial |
|---|---|---|
| Condições de pagamento e garantia | Configurações, Padrões do orçamento | Em branco |
| Validade do orçamento | Configurações, Padrões do orçamento | 10 dias |
| Margem sugerida e hora técnica | Configurações, Preços e margem | Em branco |
| Preços e custos de peças e serviços | Catálogo, ou ao incluir no orçamento | Em branco |
| Códigos originais e compatibilidade das peças | Catálogo | Em branco |
| Nome fantasia | Configurações, Dados da empresa | "MECATEC" aparece como marca. O CCMEI não registra nome fantasia; ligue a opção se ele for cadastrado. |

## Dados e segurança

- Clientes, veículos e orçamentos ficam no IndexedDB do aparelho. Nada é enviado a servidores.
- Sem **cópia de segurança**, perder o iPhone é perder os orçamentos. O arquivo de cópia pode ter senha e, nesse caso, é criptografado (AES-GCM).
- A **senha de acesso** trava a tela, mas não criptografa o banco. Ela complementa o bloqueio do iPhone, não o substitui.
- O CPF do titular e o certificado da empresa não estão neste repositório, que é público.

## Desenvolvimento

Requer Node 22 ou mais novo.

```bash
npm install
npm run dev          # aplicativo em modo de desenvolvimento
npm run typecheck
npm run lint
npm test             # regras: cálculo, validações, busca, backup, leitura do CCMEI
npm run test:e2e     # uso completo em telas de iPhone (WebKit e Chromium)
npm run build        # gera dist/, um site estático
```

Na primeira vez, os testes de uso pedem os navegadores: `npx playwright install webkit chromium`.

### Organização

| Pasta | Conteúdo |
|---|---|
| `src/domain` | Regras puras: cálculo, dinheiro, orçamento e versões, validações, busca, leitura do CCMEI |
| `src/data` | Banco local, cópia de segurança, bloqueio, orçamento de demonstração |
| `src/catalogo` | Catálogo inicial de peças, serviços e modelos de veículos |
| `src/documento` | Desenho do orçamento em PNG e compartilhamento |
| `src/features` | Telas, uma pasta por assunto |
| `src/ui` | Componentes comuns da interface |
| `src/app` | Inicialização, instalação, atualização e aparência |
| `src/config` | Dados da empresa e padrões iniciais |
| `src/pwa`, `scripts/vite-pwa.ts` | Service Worker e arquivos para uso sem internet |
| `tests/unit`, `tests/e2e` | Testes de regras e de uso |

### Decisões que convém conhecer

- **Valores são inteiros.** Dinheiro em centavos, quantidade em milésimos e percentual em centésimos. Não há conta com casas decimais de ponto flutuante.
- **O orçamento guarda cópia dos dados.** Alterar um cliente ou um preço no catálogo não muda orçamentos já feitos.
- **Imagem enviada vira versão.** Depois de compartilhar ou salvar, uma edição cria a versão seguinte e mantém a anterior no histórico.
- **O PNG é desenhado em canvas**, não a partir da tela. Sai com 2160 pixels de largura e se divide em páginas quando há muitos itens. Custos e margem ficam fora dele.
- **Endereço com `#`.** O GitHub Pages não redireciona rotas, então a navegação usa o trecho depois do `#`.
- **Catálogo.** Cada peça tem identificador derivado do nome. Para ampliar o catálogo inicial, inclua a linha em `src/catalogo` e aumente a versão em `src/catalogo/versao.ts`: quem já usa recebe os itens novos sem perder o que alterou.
