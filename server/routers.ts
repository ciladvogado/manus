import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { validarSomaAtendimentos } from "../shared/validation";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import {
  listarPagamentos,
  buscarPagamentoPorId,
  criarPagamento,
  atualizarPagamento,
  excluirPagamento,
  contarPagamentos,
  listarAtendimentosPorPagamento,
  buscarAtendimentoPorId,
  criarAtendimento,
  atualizarAtendimento,
  excluirAtendimento,
  autocompleteCpfPagador,
  autocompleteCpfBeneficiario,
  criarLog,
  listarLogs,
  contarLogs,
  atualizarComprovantePagamento,
  relatorioPagamentos,
  listarPagadoresDistintos,
  resumoDashboard,
  listarPendentesReceita,
  contarPendentesReceita,
} from "./db";
import { invokeLLM } from "./_core/llm";
import { storagePut } from "./storage";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getClientIp(req: { headers: Record<string, string | string[] | undefined>; ip?: string }) {
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(",")[0].trim();
  return req.ip ?? "desconhecido";
}

// ─── Routers ──────────────────────────────────────────────────────────────────
const pagamentosRouter = router({
  listar: publicProcedure
    .input(z.object({ page: z.number().min(1).default(1), limit: z.number().min(1).max(100).default(20) }))
    .query(async ({ input }) => {
      const [items, total] = await Promise.all([
        listarPagamentos(input.page, input.limit),
        contarPagamentos(),
      ]);
      return { items, total, page: input.page, limit: input.limit };
    }),

  buscar: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const pagamento = await buscarPagamentoPorId(input.id);
      if (!pagamento) throw new TRPCError({ code: "NOT_FOUND", message: "Pagamento não encontrado" });
      const ats = await listarAtendimentosPorPagamento(input.id);
      return { ...pagamento, atendimentos: ats };
    }),

  criar: publicProcedure
    .input(
      z.object({
        cpfPagador: z.string().min(1),
        nomePagador: z.string().min(1),
        valorTotal: z.string().min(1),
        dataPagamento: z.string().min(1),
        observacoes: z.string().optional(),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const result = await criarPagamento({
        cpfPagador: input.cpfPagador,
        nomePagador: input.nomePagador,
        valorTotal: input.valorTotal,
        dataPagamento: new Date(input.dataPagamento),
        observacoes: input.observacoes ?? null,
      });
      const insertId = (result as unknown as { insertId: number }).insertId;
      await criarLog({
        acao: "Criou Pagamento",
        idRegistro: String(insertId),
        detalhes: `Pagador: ${input.nomePagador} (${input.cpfPagador}) — Valor: R$ ${input.valorTotal}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { id: insertId };
    }),

  atualizar: publicProcedure
    .input(
      z.object({
        id: z.number(),
        cpfPagador: z.string().min(1),
        nomePagador: z.string().min(1),
        valorTotal: z.string().min(1),
        dataPagamento: z.string().min(1),
        observacoes: z.string().optional(),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const antes = await buscarPagamentoPorId(input.id);
      if (!antes) throw new TRPCError({ code: "NOT_FOUND" });
      await atualizarPagamento(input.id, {
        cpfPagador: input.cpfPagador,
        nomePagador: input.nomePagador,
        valorTotal: input.valorTotal,
        dataPagamento: new Date(input.dataPagamento),
        observacoes: input.observacoes ?? null,
      });
      await criarLog({
        acao: "Alterou Pagamento",
        idRegistro: String(input.id),
        detalhes: `Valor anterior: R$ ${antes.valorTotal} → Novo: R$ ${input.valorTotal}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { success: true };
    }),

  excluir: publicProcedure
    .input(z.object({ id: z.number(), dispositivo: z.string().optional(), ip: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      const antes = await buscarPagamentoPorId(input.id);
      if (!antes) throw new TRPCError({ code: "NOT_FOUND" });
      await excluirPagamento(input.id);
      await criarLog({
        acao: "Excluiu Pagamento",
        idRegistro: String(input.id),
        detalhes: `Pagador: ${antes.nomePagador} — Valor: R$ ${antes.valorTotal}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { success: true };
    }),

  uploadComprovante: publicProcedure
    .input(
      z.object({
        pagamentoId: z.number(),
        fileName: z.string(),
        fileBase64: z.string(),
        mimeType: z.enum(["application/pdf", "image/jpeg", "image/jpg", "image/png"]).default("application/pdf"),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const pagamento = await buscarPagamentoPorId(input.pagamentoId);
      if (!pagamento) throw new TRPCError({ code: "NOT_FOUND" });
      const buffer = Buffer.from(input.fileBase64, "base64");
      const ext = input.fileName.split(".").pop()?.toLowerCase() ?? "pdf";
      const key = `comprovantes/${input.pagamentoId}/${Date.now()}-${input.fileName}`;
      const { url } = await storagePut(key, buffer, input.mimeType);
      await atualizarComprovantePagamento(input.pagamentoId, {
        comprovanteKey: key,
        comprovanteUrl: url,
        comprovanteNome: input.fileName,
      });
      await criarLog({
        acao: "Anexou Comprovante",
        idRegistro: String(input.pagamentoId),
        detalhes: `Arquivo: ${input.fileName}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { url, key };
    }),

  /** Valida server-side se a soma dos atendimentos bate com o valor total */
  validarSoma: publicProcedure
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      const pagamento = await buscarPagamentoPorId(input.id);
      if (!pagamento) throw new TRPCError({ code: "NOT_FOUND" });
      const ats = await listarAtendimentosPorPagamento(input.id);
      const valores = ats.map((a) => Number(a.valorConsulta));
      const resultado = validarSomaAtendimentos(Number(pagamento.valorTotal), valores);
      return { ...resultado, valorTotal: Number(pagamento.valorTotal), quantidadeAtendimentos: ats.length };
    }),
});

const atendimentosRouter = router({
  listarPorPagamento: publicProcedure
    .input(z.object({ pagamentoId: z.number() }))
    .query(({ input }) => listarAtendimentosPorPagamento(input.pagamentoId)),

  criar: publicProcedure
    .input(
      z.object({
        pagamentoId: z.number(),
        cpfBeneficiario: z.string().min(1),
        nomeBeneficiario: z.string().min(1),
        dataConsulta: z.string().min(1),
        descricao: z.string().default("CONSULTA"),
        valorConsulta: z.string().min(1),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const result = await criarAtendimento({
        pagamentoId: input.pagamentoId,
        cpfBeneficiario: input.cpfBeneficiario,
        nomeBeneficiario: input.nomeBeneficiario,
        dataConsulta: new Date(input.dataConsulta),
        descricao: input.descricao || "CONSULTA",
        valorConsulta: input.valorConsulta,
      });
      const insertId = (result as unknown as { insertId: number }).insertId;
      await criarLog({
        acao: "Criou Atendimento",
        idRegistro: String(insertId),
        detalhes: `Beneficiário: ${input.nomeBeneficiario} — Valor: R$ ${input.valorConsulta}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { id: insertId };
    }),

  atualizar: publicProcedure
    .input(
      z.object({
        id: z.number(),
        cpfBeneficiario: z.string().min(1),
        nomeBeneficiario: z.string().min(1),
        dataConsulta: z.string().min(1),
        descricao: z.string().default("CONSULTA"),
        valorConsulta: z.string().min(1),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const antes = await buscarAtendimentoPorId(input.id);
      if (!antes) throw new TRPCError({ code: "NOT_FOUND" });
      await atualizarAtendimento(input.id, {
        cpfBeneficiario: input.cpfBeneficiario,
        nomeBeneficiario: input.nomeBeneficiario,
        dataConsulta: new Date(input.dataConsulta),
        descricao: input.descricao || "CONSULTA",
        valorConsulta: input.valorConsulta,
      });
      await criarLog({
        acao: "Alterou Atendimento",
        idRegistro: String(input.id),
        detalhes: `Beneficiário: ${input.nomeBeneficiario} — Valor anterior: R$ ${antes.valorConsulta} → Novo: R$ ${input.valorConsulta}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { success: true };
    }),

  excluir: publicProcedure
    .input(z.object({ id: z.number(), dispositivo: z.string().optional(), ip: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      const antes = await buscarAtendimentoPorId(input.id);
      if (!antes) throw new TRPCError({ code: "NOT_FOUND" });
      await excluirAtendimento(input.id);
      await criarLog({
        acao: "Excluiu Atendimento",
        idRegistro: String(input.id),
        detalhes: `Beneficiário: ${antes.nomeBeneficiario} — Valor: R$ ${antes.valorConsulta}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { success: true };
    }),

  uploadPdf: publicProcedure
    .input(
      z.object({
        atendimentoId: z.number(),
        fileName: z.string(),
        fileBase64: z.string(),
        mimeType: z.enum(["application/pdf", "image/jpeg", "image/png", "image/jpg"]).optional(),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const mime = input.mimeType ?? "application/pdf";
      const buffer = Buffer.from(input.fileBase64, "base64");
      const key = `recibos/${input.atendimentoId}/${Date.now()}-${input.fileName}`;
      const { url } = await storagePut(key, buffer, mime);
      await atualizarAtendimento(input.atendimentoId, {
        arquivoKey: key,
        arquivoUrl: url,
        arquivoNome: input.fileName,
      });
      await criarLog({
        acao: "Anexou PDF",
        idRegistro: String(input.atendimentoId),
        detalhes: `Arquivo: ${input.fileName}`,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      // Extração automática via LLM apenas para PDFs
      let dadosExtraidos: { numero: string | null; data: string | null } = { numero: null, data: null };
      if (mime === "application/pdf") {
        try {
          const resp = await invokeLLM({
            messages: [
              {
                role: "system",
                content: "Você é um extrator de dados de recibos do Recibo Saúde da Receita Federal brasileira. Extraia o número do recibo e a data de emissão. Responda APENAS em JSON com os campos: numero (string com o número do recibo, ex: '2024-123456') e data (string no formato ISO 8601, ex: '2024-03-15'). Se não encontrar, use null.",
              },
              {
                role: "user",
                content: [
                  { type: "text", text: "Extraia o número do recibo e a data de emissão deste PDF do Recibo Saúde da Receita Federal:" },
                  { type: "file_url", file_url: { url, mime_type: "application/pdf" } },
                ],
              },
            ],
            response_format: {
              type: "json_schema",
              json_schema: {
                name: "recibo_dados",
                strict: true,
                schema: {
                  type: "object",
                  properties: {
                    numero: { type: ["string", "null"], description: "Número do recibo" },
                    data: { type: ["string", "null"], description: "Data de emissão ISO 8601" },
                  },
                  required: ["numero", "data"],
                  additionalProperties: false,
                },
              },
            },
          });
          const content = resp?.choices?.[0]?.message?.content;
          if (content) {
            const parsed = typeof content === "string" ? JSON.parse(content) : content;
            dadosExtraidos = { numero: parsed.numero ?? null, data: parsed.data ?? null };
            if (dadosExtraidos.numero || dadosExtraidos.data) {
              await atualizarAtendimento(input.atendimentoId, {
                reciboReceitaEmitido: 1,
                reciboReceitaNumero: dadosExtraidos.numero ?? undefined,
                reciboReceitaData: dadosExtraidos.data ? new Date(dadosExtraidos.data) : undefined,
              });
              await criarLog({
                acao: "Recibo Receita Saúde Extraído via LLM",
                idRegistro: String(input.atendimentoId),
                detalhes: `Número: ${dadosExtraidos.numero ?? 'não encontrado'} | Data: ${dadosExtraidos.data ?? 'não encontrada'}`,
                dispositivo: input.dispositivo ?? null,
                ip: input.ip ?? getClientIp(ctx.req),
                tipo: "auditoria",
              });
            }
          }
        } catch (e) {
          console.warn("[LLM] Falha na extração do recibo:", e);
        }
      }
      return { url, key, dadosExtraidos };
    }),
  marcarReciboReceita: publicProcedure
    .input(
      z.object({
        atendimentoId: z.number(),
        emitido: z.boolean(),
        numero: z.string().optional().nullable(),
        data: z.string().optional().nullable(),
        dispositivo: z.string().optional(),
        ip: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const antes = await buscarAtendimentoPorId(input.atendimentoId);
      if (!antes) throw new TRPCError({ code: "NOT_FOUND" });
      // Só permite marcar como emitido se tiver PDF anexado
      if (input.emitido && !antes.arquivoKey) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "É necessário anexar o PDF do recibo antes de marcar como emitido.",
        });
      }
      await atualizarAtendimento(input.atendimentoId, {
        reciboReceitaEmitido: input.emitido ? 1 : 0,
        reciboReceitaNumero: input.numero ?? undefined,
        reciboReceitaData: input.data ? new Date(input.data) : undefined,
      });
      await criarLog({
        acao: input.emitido ? "Marcou Recibo Receita Saúde" : "Desmarcou Recibo Receita Saúde",
        idRegistro: String(input.atendimentoId),
        detalhes: input.emitido
          ? `Número: ${input.numero ?? '-'} | Data: ${input.data ?? '-'}`
          : "Desmarcado manualmente",
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "auditoria",
      });
      return { success: true };
    }),
});

const autocompleteRouter = router({
  pagador: publicProcedure
    .input(z.object({ termo: z.string().min(1) }))
    .query(({ input }) => autocompleteCpfPagador(input.termo)),

  beneficiario: publicProcedure
    .input(z.object({ termo: z.string().min(1) }))
    .query(({ input }) => autocompleteCpfBeneficiario(input.termo)),
});

const logsRouter = router({
  listar: publicProcedure
    .input(
      z.object({
        tipo: z.enum(["auditoria", "acesso"]).optional(),
        page: z.number().min(1).default(1),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ input }) => {
      const [items, total] = await Promise.all([
        listarLogs(input.tipo, input.page, input.limit),
        contarLogs(input.tipo),
      ]);
      return { items, total, page: input.page, limit: input.limit };
    }),

  registrarAcesso: publicProcedure
    .input(z.object({ dispositivo: z.string().optional(), ip: z.string().optional() }))
    .mutation(async ({ input, ctx }) => {
      await criarLog({
        acao: "Acesso ao Sistema",
        idRegistro: null,
        detalhes: null,
        dispositivo: input.dispositivo ?? null,
        ip: input.ip ?? getClientIp(ctx.req),
        tipo: "acesso",
      });
      return { success: true };
    }),
});

const relatorioRouter = router({
  buscar: publicProcedure
    .input(
      z.object({
        dataInicio: z.date(),
        dataFim: z.date(),
        cpfPagador: z.string().nullable().optional(),
      })
    )
    .query(async ({ input }) => {
      const items = await relatorioPagamentos({
        dataInicio: input.dataInicio,
        dataFim: input.dataFim,
        cpfPagador: input.cpfPagador,
      });
      const totalValor = items.reduce((acc, p) => acc + Number(p.valorTotal), 0);
      return { items, totalValor, count: items.length };
    }),

  listaPagadores: publicProcedure.query(() => listarPagadoresDistintos()),
});

const dashboardRouter = router({
  resumo: publicProcedure.query(() => resumoDashboard()),
  pendentes: publicProcedure
    .input(z.object({ page: z.number().min(1).default(1), limit: z.number().min(1).max(100).default(50) }))
    .query(async ({ input }) => {
      const [items, total] = await Promise.all([
        listarPendentesReceita(input.page, input.limit),
        contarPendentesReceita(),
      ]);
      return { items, total, page: input.page, limit: input.limit };
    }),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  pagamentos: pagamentosRouter,
  atendimentos: atendimentosRouter,
  autocomplete: autocompleteRouter,
  logs: logsRouter,
  relatorio: relatorioRouter,
  dashboard: dashboardRouter,
});

export type AppRouter = typeof appRouter;
