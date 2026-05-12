# Recibo Saúde — TODO

## Banco de Dados / Schema
- [x] Tabela `pagamentos` (cpfPagador, nomePagador, valorTotal, dataPagamento, createdAt)
- [x] Tabela `atendimentos` (pagamentoId, cpfBeneficiario, nomeBeneficiario, dataConsulta, descricao, valorConsulta, arquivoKey, arquivoUrl)
- [x] Tabela `log_sistema` (acao, dataHora, idRegistro, detalhes, dispositivo, ip)
- [x] Migrar schema com pnpm db:push

## Backend (tRPC Routers)
- [x] Router `pagamentos.criar` — cria pagamento + log
- [x] Router `pagamentos.listar` — lista com atendimentos
- [x] Router `pagamentos.buscar` — detalhe por ID
- [x] Router `pagamentos.atualizar` — edita + log
- [x] Router `pagamentos.excluir` — exclui + log
- [x] Router `atendimentos.criar` — cria atendimento vinculado
- [x] Router `atendimentos.atualizar` — edita + log
- [x] Router `atendimentos.excluir` — exclui + log
- [x] Router `atendimentos.uploadPdf` — upload para S3 + salva key/url
- [x] Router `autocomplete.cpf` — sugestões por CPF
- [x] Router `autocomplete.nome` — sugestões por nome
- [x] Router `logs.listar` — lista Log_Sistema paginado
- [x] Router `logs.registrarAcesso` — registra log de acesso (dispositivo, IP)
- [x] Validação: soma atendimentos == valorTotal no save

## Frontend — Design System
- [x] Paleta de cores premium (tons escuros/dourados ou azul-marinho/branco)
- [x] Tipografia refinada (Google Fonts)
- [x] Componente de layout mobile-first com navegação inferior
- [x] Componente de Card de Pagamento
- [x] Componente de Card de Atendimento
- [x] Componente de Autocomplete de CPF/Nome

## Frontend — Telas
- [x] Tela: Listagem de Pagamentos (Home)
- [x] Tela: Cadastro/Edição de Pagamento
- [x] Tela: Detalhe do Pagamento com atendimentos vinculados
- [x] Tela: Cadastro/Edição de Atendimento com upload de PDF
- [x] Tela: Visualização de PDF do atendimento
- [x] Tela: Logs de Auditoria e Acesso

## Funcionalidades Especiais
- [x] Auto-complete inteligente CPF/Nome (pagador e beneficiário)
- [x] Validação de trava: soma consultas == valor total pago
- [x] Upload de PDF por atendimento (S3)
- [x] Data de Inclusão automática e imutável
- [x] Log automático em cada CRUD
- [x] Log de acesso automático ao abrir o app
- [x] Descrição padrão "CONSULTA" no atendimento

## Testes
- [x] Teste unitário: validação soma atendimentos
- [x] Teste unitário: criação de log após CRUD

## Comprovante de Pagamento
- [x] Adicionar colunas `comprovanteKey`, `comprovanteUrl`, `comprovanteNome` na tabela `pagamentos`
- [x] Migrar schema com pnpm db:push
- [x] Router `pagamentos.uploadComprovante` — upload PDF/JPG para S3 + log
- [x] Exibir área de upload de comprovante na tela de detalhe do pagamento
- [x] Exibir comprovante na tela de detalhe do pagamento (visualizar PDF/imagem)
- [x] Log de auditoria ao anexar comprovante

## Melhorias V2

- [x] Visualização inline de imagem (JPG/PNG) no ComprovanteUpload
- [x] Tela de Relatório (/relatorio) com navegação mensal (mês atual + botões anterior/próximo)
- [x] Filtro por período (data inicial e data final) na tela de Relatório
- [x] Filtro por Pagador (lista de pagadores, seleção única) na tela de Relatório
- [x] Router `relatorio.buscar` — busca com filtros de data e pagador
- [x] Router `relatorio.listaPagadores` — lista distinta de pagadores para o filtro
- [x] Exportação do pagamento em PDF (resumo com dados, atendimentos e link do comprovante)
- [x] Rota REST GET /api/pagamento/:id/pdf — gera PDF server-side com pdfkit
- [x] Botão "Exportar PDF" (Download) na tela de detalhe do pagamento
- [x] Link para /relatorio na navegação inferior do AppLayout
