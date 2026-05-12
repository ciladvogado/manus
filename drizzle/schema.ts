import {
  int,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  mysqlEnum,
} from "drizzle-orm/mysql-core";

// ─── Usuários (mantido do template) ───────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Pagamentos ───────────────────────────────────────────────────────────────
export const pagamentos = mysqlTable("pagamentos", {
  id: int("id").autoincrement().primaryKey(),
  cpfPagador: varchar("cpfPagador", { length: 14 }).notNull(),
  nomePagador: varchar("nomePagador", { length: 255 }).notNull(),
  valorTotal: decimal("valorTotal", { precision: 10, scale: 2 }).notNull(),
  dataPagamento: timestamp("dataPagamento").notNull(),
  /** Data de Inclusão: gerada automaticamente, nunca editável pelo usuário */
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  /** Comprovante de pagamento (PDF ou imagem) */
  comprovanteKey: text("comprovanteKey"),
  comprovanteUrl: text("comprovanteUrl"),
  comprovanteNome: varchar("comprovanteNome", { length: 255 }),
  /** Observações internas do pagamento (opcional) */
  observacoes: text("observacoes"),
});

export type Pagamento = typeof pagamentos.$inferSelect;
export type InsertPagamento = typeof pagamentos.$inferInsert;

// ─── Atendimentos ─────────────────────────────────────────────────────────────
export const atendimentos = mysqlTable("atendimentos", {
  id: int("id").autoincrement().primaryKey(),
  pagamentoId: int("pagamentoId").notNull(),
  cpfBeneficiario: varchar("cpfBeneficiario", { length: 14 }).notNull(),
  nomeBeneficiario: varchar("nomeBeneficiario", { length: 255 }).notNull(),
  dataConsulta: timestamp("dataConsulta").notNull(),
  /** Padrão: "CONSULTA" */
  descricao: varchar("descricao", { length: 255 }).notNull().default("CONSULTA"),
  valorConsulta: decimal("valorConsulta", { precision: 10, scale: 2 }).notNull(),
  /** Chave S3 do PDF anexado */
  arquivoKey: text("arquivoKey"),
  /** URL pública/assinada do PDF */
  arquivoUrl: text("arquivoUrl"),
  arquivoNome: varchar("arquivoNome", { length: 255 }),
  /** Recibo Receita Saúde: só pode ser marcado após PDF do recibo ser anexado */
  reciboReceitaEmitido: int("reciboReceitaEmitido").default(0).notNull(),
  reciboReceitaNumero: varchar("reciboReceitaNumero", { length: 50 }),
  reciboReceitaData: timestamp("reciboReceitaData"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Atendimento = typeof atendimentos.$inferSelect;
export type InsertAtendimento = typeof atendimentos.$inferInsert;

// ─── Log_Sistema (Auditoria) ──────────────────────────────────────────────────
export const logSistema = mysqlTable("log_sistema", {
  id: int("id").autoincrement().primaryKey(),
  /** Ex: "Criou Pagamento", "Alterou Atendimento", "Excluiu Registro", "Acesso ao Sistema" */
  acao: varchar("acao", { length: 100 }).notNull(),
  dataHora: timestamp("dataHora").defaultNow().notNull(),
  /** ID do registro afetado (pagamento ou atendimento) */
  idRegistro: varchar("idRegistro", { length: 64 }),
  /** Ex: "Valor alterado de R$100 para R$200" */
  detalhes: text("detalhes"),
  /** Informações do dispositivo/browser */
  dispositivo: text("dispositivo"),
  /** IP do cliente */
  ip: varchar("ip", { length: 64 }),
  /** Tipo: 'auditoria' ou 'acesso' */
  tipo: mysqlEnum("tipo", ["auditoria", "acesso"]).default("auditoria").notNull(),
});

export type LogSistema = typeof logSistema.$inferSelect;
export type InsertLogSistema = typeof logSistema.$inferInsert;
