import { and, between, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  pagamentos,
  atendimentos,
  logSistema,
  InsertPagamento,
  InsertAtendimento,
  InsertLogSistema,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ─── Users ────────────────────────────────────────────────────────────────────
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;

  for (const field of textFields) {
    const value = user[field];
    if (value === undefined) continue;
    const normalized = value ?? null;
    values[field] = normalized;
    updateSet[field] = normalized;
  }

  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }

  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ─── Pagamentos ───────────────────────────────────────────────────────────────
export async function listarPagamentos(page = 1, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  const offset = (page - 1) * limit;
  return db
    .select()
    .from(pagamentos)
    .orderBy(desc(pagamentos.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function buscarPagamentoPorId(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(pagamentos).where(eq(pagamentos.id, id)).limit(1);
  return result[0];
}

export async function criarPagamento(data: InsertPagamento) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(pagamentos).values(data);
  return result[0];
}

export async function atualizarPagamento(
  id: number,
  data: Partial<Pick<InsertPagamento, "cpfPagador" | "nomePagador" | "valorTotal" | "dataPagamento" | "observacoes">>
) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.update(pagamentos).set(data).where(eq(pagamentos.id, id));
}

export async function excluirPagamento(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.delete(atendimentos).where(eq(atendimentos.pagamentoId, id));
  await db.delete(pagamentos).where(eq(pagamentos.id, id));
}

export async function atualizarComprovantePagamento(
  id: number,
  data: { comprovanteKey: string; comprovanteUrl: string; comprovanteNome: string }
) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.update(pagamentos).set(data).where(eq(pagamentos.id, id));
}

export async function contarPagamentos() {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ count: sql<number>`count(*)` }).from(pagamentos);
  return Number(result[0]?.count ?? 0);
}

// ─── Atendimentos ─────────────────────────────────────────────────────────────
export async function listarAtendimentosPorPagamento(pagamentoId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(atendimentos)
    .where(eq(atendimentos.pagamentoId, pagamentoId))
    .orderBy(atendimentos.dataConsulta);
}

export async function buscarAtendimentoPorId(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(atendimentos).where(eq(atendimentos.id, id)).limit(1);
  return result[0];
}

export async function criarAtendimento(data: InsertAtendimento) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  const result = await db.insert(atendimentos).values(data);
  return result[0];
}

export async function atualizarAtendimento(
  id: number,
  data: Partial<Omit<InsertAtendimento, "pagamentoId" | "createdAt">>
) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.update(atendimentos).set(data).where(eq(atendimentos.id, id));
}

export async function excluirAtendimento(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await db.delete(atendimentos).where(eq(atendimentos.id, id));
}

// ─── Autocomplete ─────────────────────────────────────────────────────────────
export async function autocompleteCpfPagador(termo: string) {
  const db = await getDb();
  if (!db) return [];
  return db
    .selectDistinct({ cpf: pagamentos.cpfPagador, nome: pagamentos.nomePagador })
    .from(pagamentos)
    .where(or(like(pagamentos.cpfPagador, `%${termo}%`), like(pagamentos.nomePagador, `%${termo}%`)))
    .limit(10);
}

export async function autocompleteCpfBeneficiario(termo: string) {
  const db = await getDb();
  if (!db) return [];
  return db
    .selectDistinct({ cpf: atendimentos.cpfBeneficiario, nome: atendimentos.nomeBeneficiario })
    .from(atendimentos)
    .where(
      or(
        like(atendimentos.cpfBeneficiario, `%${termo}%`),
        like(atendimentos.nomeBeneficiario, `%${termo}%`)
      )
    )
    .limit(10);
}

// ─── Log_Sistema ──────────────────────────────────────────────────────────────
export async function criarLog(data: InsertLogSistema) {
  const db = await getDb();
  if (!db) return;
  await db.insert(logSistema).values(data);
}

export async function listarLogs(tipo?: "auditoria" | "acesso", page = 1, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  const offset = (page - 1) * limit;
  const query = db
    .select()
    .from(logSistema)
    .orderBy(desc(logSistema.dataHora))
    .limit(limit)
    .offset(offset);

  if (tipo) {
    return db
      .select()
      .from(logSistema)
      .where(eq(logSistema.tipo, tipo))
      .orderBy(desc(logSistema.dataHora))
      .limit(limit)
      .offset(offset);
  }
  return query;
}

export async function contarLogs(tipo?: "auditoria" | "acesso") {
  const db = await getDb();
  if (!db) return 0;
  if (tipo) {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(logSistema)
      .where(eq(logSistema.tipo, tipo));
    return Number(result[0]?.count ?? 0);
  }
  const result = await db.select({ count: sql<number>`count(*)` }).from(logSistema);
  return Number(result[0]?.count ?? 0);
}

// ─── Relatório ────────────────────────────────────────────────────────────────
export async function relatorioPagamentos(filtros: {
  dataInicio: Date;
  dataFim: Date;
  cpfPagador?: string | null;
}) {
  const db = await getDb();
  if (!db) return [];

  const conditions = [
    gte(pagamentos.dataPagamento, filtros.dataInicio),
    lte(pagamentos.dataPagamento, filtros.dataFim),
  ];

  if (filtros.cpfPagador) {
    conditions.push(eq(pagamentos.cpfPagador, filtros.cpfPagador));
  }

  const rows = await db
    .select()
    .from(pagamentos)
    .where(and(...conditions))
    .orderBy(desc(pagamentos.dataPagamento));

  return rows;
}

export async function listarPagadoresDistintos() {
  const db = await getDb();
  if (!db) return [];
  return db
    .selectDistinct({ cpf: pagamentos.cpfPagador, nome: pagamentos.nomePagador })
    .from(pagamentos)
    .orderBy(pagamentos.nomePagador);
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export async function resumoDashboard() {
  const db = await getDb();
  if (!db) return { totalPagamentos: 0, totalAtendimentos: 0, pendentes: 0, emitidos: 0, valorTotal: "0" };

  const [totPag] = await db.select({ count: sql<number>`count(*)` }).from(pagamentos);
  const [totAte] = await db.select({ count: sql<number>`count(*)` }).from(atendimentos);
  const [pendentes] = await db
    .select({ count: sql<number>`count(*)` })
    .from(atendimentos)
    .where(eq(atendimentos.reciboReceitaEmitido, 0));
  const [emitidos] = await db
    .select({ count: sql<number>`count(*)` })
    .from(atendimentos)
    .where(eq(atendimentos.reciboReceitaEmitido, 1));
  const [valor] = await db
    .select({ total: sql<string>`COALESCE(SUM(valorTotal), 0)` })
    .from(pagamentos);

  return {
    totalPagamentos: Number(totPag?.count ?? 0),
    totalAtendimentos: Number(totAte?.count ?? 0),
    pendentes: Number(pendentes?.count ?? 0),
    emitidos: Number(emitidos?.count ?? 0),
    valorTotal: String(valor?.total ?? "0"),
  };
}

export async function listarPendentesReceita(page = 1, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  const offset = (page - 1) * limit;
  return db
    .select({
      id: atendimentos.id,
      pagamentoId: atendimentos.pagamentoId,
      cpfBeneficiario: atendimentos.cpfBeneficiario,
      nomeBeneficiario: atendimentos.nomeBeneficiario,
      dataConsulta: atendimentos.dataConsulta,
      descricao: atendimentos.descricao,
      valorConsulta: atendimentos.valorConsulta,
      arquivoKey: atendimentos.arquivoKey,
      arquivoUrl: atendimentos.arquivoUrl,
      reciboReceitaEmitido: atendimentos.reciboReceitaEmitido,
      reciboReceitaNumero: atendimentos.reciboReceitaNumero,
      reciboReceitaData: atendimentos.reciboReceitaData,
      nomePagador: pagamentos.nomePagador,
      cpfPagador: pagamentos.cpfPagador,
      dataPagamento: pagamentos.dataPagamento,
    })
    .from(atendimentos)
    .innerJoin(pagamentos, eq(atendimentos.pagamentoId, pagamentos.id))
    .where(eq(atendimentos.reciboReceitaEmitido, 0))
    .orderBy(desc(atendimentos.dataConsulta))
    .limit(limit)
    .offset(offset);
}

export async function contarPendentesReceita() {
  const db = await getDb();
  if (!db) return 0;
  const [r] = await db
    .select({ count: sql<number>`count(*)` })
    .from(atendimentos)
    .where(eq(atendimentos.reciboReceitaEmitido, 0));
  return Number(r?.count ?? 0);
}

