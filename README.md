# Recibo Saúde — Sistema de Gestão de Recibos Médicos

> Aplicação web completa para emissão, gestão e controle de recibos de saúde, com leitura automática de PDF via IA, exportação em PDF, trilha de auditoria e dashboard de indicadores.

---

## Visão Geral

O **Recibo Saúde** é um sistema web desenvolvido com React 19, TypeScript, tRPC e MySQL/TiDB, voltado para profissionais de saúde (médicos, psicólogos, fisioterapeutas, nutricionistas, etc.) que precisam gerenciar pagamentos e emitir recibos de atendimento com conformidade fiscal.

### Funcionalidades Principais

- **Gestão de Pagamentos**: cadastro completo com múltiplos atendimentos por pagamento, validação de soma server-side e autocomplete inteligente de CPF/Nome.
- **Leitura Automática de PDF**: extração de dados do Recibo de Receita Saúde via IA (LLM), com possibilidade de edição manual pelo usuário.
- **Exportação em PDF**: geração de recibos em PDF formatados, prontos para entrega ao paciente.
- **Upload de Comprovantes**: anexo de comprovantes de pagamento (PDF, JPG, PNG) diretamente no registro.
- **Dashboard de Indicadores**: visão geral de pendências, totais e status dos recibos emitidos.
- **Relatórios**: filtro por período, por pagador e exportação de relatórios mensais.
- **Trilha de Auditoria**: log completo de todas as ações realizadas no sistema.
- **Autenticação OAuth**: login seguro via Manus OAuth.

---

## Stack Tecnológica

| Camada | Tecnologia |
|---|---|
| Frontend | React 19 + Vite + Tailwind CSS 4 + shadcn/ui |
| Backend | Node.js + Express 4 + tRPC 11 |
| Banco de Dados | MySQL / TiDB (via Drizzle ORM) |
| Autenticação | Manus OAuth (JWT) |
| Armazenamento | S3-compatible (Manus Storage) |
| IA / LLM | Manus Built-in LLM API |
| Geração de PDF | pdfkit |
| Testes | Vitest |

---

## Pré-requisitos

- **Node.js** >= 18.x
- **pnpm** >= 8.x
- **MySQL** ou **TiDB** (banco de dados relacional compatível)
- Conta na plataforma **[Manus](https://manus.im)** (para OAuth, LLM e Storage)

---

## Instalação e Configuração

### 1. Clone o Repositório

```bash
git clone https://github.com/ciladvogado/MANUS.git
cd MANUS
```

### 2. Instale as Dependências

```bash
pnpm install
```

### 3. Configure as Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto com base no `.env.example`:

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas credenciais (veja a seção [Variáveis de Ambiente](#variáveis-de-ambiente) abaixo).

### 4. Execute as Migrações do Banco de Dados

```bash
pnpm db:push
```

### 5. Inicie o Servidor de Desenvolvimento

```bash
pnpm dev
```

A aplicação estará disponível em `http://localhost:3000`.

---

## Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:

```env
# ── Banco de Dados ──────────────────────────────────────────────────────────
DATABASE_URL=mysql://usuario:senha@host:3306/recibo_saude

# ── Autenticação JWT ────────────────────────────────────────────────────────
JWT_SECRET=sua_chave_secreta_aqui

# ── Manus OAuth (obtenha em https://manus.im/developer) ────────────────────
VITE_APP_ID=seu_app_id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://login.manus.im

# ── Manus Built-in APIs (LLM + Storage) ────────────────────────────────────
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=sua_chave_api_server
VITE_FRONTEND_FORGE_API_KEY=sua_chave_api_frontend
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im

# ── Informações do Proprietário ─────────────────────────────────────────────
OWNER_OPEN_ID=seu_open_id
OWNER_NAME=Seu Nome

# ── Analytics (opcional) ────────────────────────────────────────────────────
VITE_ANALYTICS_ENDPOINT=
VITE_ANALYTICS_WEBSITE_ID=
```

> **Importante:** Nunca faça commit do arquivo `.env` com credenciais reais. O arquivo `.gitignore` já está configurado para ignorá-lo.

---

## Estrutura do Projeto

```
recibo-saude/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── pages/             # Páginas da aplicação
│   │   │   ├── Home.tsx       # Dashboard principal
│   │   │   ├── Pagamentos.tsx # Listagem de pagamentos
│   │   │   ├── NovoPagamento.tsx
│   │   │   ├── DetalhePagamento.tsx
│   │   │   └── Relatorio.tsx  # Relatórios mensais
│   │   ├── components/        # Componentes reutilizáveis
│   │   ├── hooks/             # Custom hooks
│   │   └── lib/trpc.ts        # Cliente tRPC
├── server/                    # Backend Express + tRPC
│   ├── routers.ts             # Procedures tRPC
│   ├── db.ts                  # Helpers de banco de dados
│   └── _core/                 # Infraestrutura (OAuth, LLM, Storage)
├── drizzle/
│   └── schema.ts              # Schema do banco de dados
├── shared/                    # Tipos e constantes compartilhados
├── .env.example               # Modelo de variáveis de ambiente
└── todo.md                    # Histórico de funcionalidades
```

---

## Scripts Disponíveis

| Comando | Descrição |
|---|---|
| `pnpm dev` | Inicia o servidor de desenvolvimento |
| `pnpm build` | Gera o build de produção |
| `pnpm db:push` | Aplica as migrações do banco de dados |
| `pnpm test` | Executa os testes unitários (Vitest) |
| `pnpm lint` | Verifica o código com ESLint |

---

## Deploy na Plataforma Manus

Este projeto foi desenvolvido e otimizado para deploy na plataforma **[Manus](https://manus.im)**:

1. Importe o repositório no painel do Manus
2. Configure as variáveis de ambiente nas configurações do projeto
3. Clique em **Publish** para fazer o deploy

Para outros provedores de hospedagem (Railway, Render, Fly.io), certifique-se de que o ambiente suporte Node.js >= 18 e configure todas as variáveis de ambiente listadas acima.

---

## Obtendo Credenciais Manus

Para utilizar as funcionalidades de OAuth, LLM e Storage, você precisará de uma conta na plataforma Manus:

1. Acesse [manus.im](https://manus.im) e crie uma conta
2. No painel do desenvolvedor, crie um novo aplicativo para obter o `VITE_APP_ID`
3. As chaves de API (`BUILT_IN_FORGE_API_KEY`, `VITE_FRONTEND_FORGE_API_KEY`) são geradas automaticamente ao criar um projeto na plataforma

---

## Contribuição

Contribuições são bem-vindas! Para contribuir:

1. Faça um fork do repositório
2. Crie uma branch para sua feature: `git checkout -b feature/minha-feature`
3. Faça commit das suas alterações: `git commit -m 'feat: adiciona minha feature'`
4. Faça push para a branch: `git push origin feature/minha-feature`
5. Abra um Pull Request

---

## Licença

Este projeto está licenciado sob a [MIT License](LICENSE).

---

## Autor

Desenvolvido por **Dr. Cil Farney Rodrigues** — Advogado, Contador e Programador.

- GitHub: [@ciladvogado](https://github.com/ciladvogado)
- Localização: Goiânia/GO, Brasil

---

*Projeto desenvolvido com assistência da plataforma [Manus AI](https://manus.im).*
