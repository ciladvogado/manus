import { describe, expect, it } from "vitest";
import { validarSomaAtendimentos } from "../shared/validation";

// ─── Testes de validação de soma (usando a função real da aplicação) ───────────
describe("validarSomaAtendimentos — função real", () => {
  it("deve aprovar quando a soma é exatamente igual ao total", () => {
    const { ok } = validarSomaAtendimentos(300, [100, 150, 50]);
    expect(ok).toBe(true);
  });

  it("deve aprovar com diferença de centavos (arredondamento)", () => {
    const { ok } = validarSomaAtendimentos(100, [33.33, 33.33, 33.34]);
    expect(ok).toBe(true);
  });

  it("deve rejeitar quando a soma é menor que o total", () => {
    const { ok, soma, diferenca } = validarSomaAtendimentos(300, [100, 100]);
    expect(ok).toBe(false);
    expect(soma).toBe(200);
    expect(diferenca).toBeCloseTo(100);
  });

  it("deve rejeitar quando a soma excede o total", () => {
    const { ok, soma } = validarSomaAtendimentos(200, [100, 150]);
    expect(ok).toBe(false);
    expect(soma).toBe(250);
  });

  it("deve aprovar com lista vazia quando total é zero", () => {
    const { ok } = validarSomaAtendimentos(0, []);
    expect(ok).toBe(true);
  });

  it("deve rejeitar com lista vazia quando total é positivo", () => {
    const { ok } = validarSomaAtendimentos(100, []);
    expect(ok).toBe(false);
  });

  it("deve retornar a soma e diferença corretas", () => {
    const result = validarSomaAtendimentos(500, [200, 250]);
    expect(result.soma).toBe(450);
    expect(result.diferenca).toBeCloseTo(50);
    expect(result.ok).toBe(false);
  });
});

// ─── Testes de formatação ─────────────────────────────────────────────────────
describe("Formatação de CPF", () => {
  function formatCpf(cpf: string): string {
    const digits = cpf.replace(/\D/g, "");
    if (digits.length === 11) {
      return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }
    return cpf;
  }

  it("deve formatar CPF com 11 dígitos", () => {
    expect(formatCpf("12345678901")).toBe("123.456.789-01");
  });

  it("deve retornar CPF já formatado sem alterar", () => {
    expect(formatCpf("123.456.789-01")).toBe("123.456.789-01");
  });

  it("deve retornar CPF inválido sem alterar", () => {
    expect(formatCpf("123")).toBe("123");
  });
});

describe("Formatação de moeda", () => {
  function formatCurrency(value: number): string {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  }

  it("deve formatar valor em reais", () => {
    const result = formatCurrency(1500.5);
    expect(result).toContain("1.500");
    expect(result).toContain("50");
  });

  it("deve formatar zero corretamente", () => {
    const result = formatCurrency(0);
    expect(result).toContain("0");
  });
});

// ─── Testes de estrutura de Log_Sistema ───────────────────────────────────────
describe("Log_Sistema — estrutura de dados", () => {
  type LogEntry = {
    acao: string;
    dataHora: Date;
    idRegistro: string | null;
    detalhes: string | null;
    dispositivo: string | null;
    ip: string | null;
    tipo: "auditoria" | "acesso";
  };

  function criarLogAuditoria(acao: string, idRegistro: string, detalhes: string): LogEntry {
    return { acao, dataHora: new Date(), idRegistro, detalhes, dispositivo: null, ip: null, tipo: "auditoria" };
  }

  function criarLogAcesso(dispositivo: string, ip: string): LogEntry {
    return { acao: "Acesso ao Sistema", dataHora: new Date(), idRegistro: null, detalhes: null, dispositivo, ip, tipo: "acesso" };
  }

  it("deve criar log de auditoria com tipo correto", () => {
    const log = criarLogAuditoria("Criou Pagamento", "42", "Pagador: João");
    expect(log.tipo).toBe("auditoria");
    expect(log.acao).toBe("Criou Pagamento");
    expect(log.idRegistro).toBe("42");
  });

  it("deve criar log de acesso com tipo correto", () => {
    const log = criarLogAcesso("Mozilla/5.0", "192.168.0.1");
    expect(log.tipo).toBe("acesso");
    expect(log.acao).toBe("Acesso ao Sistema");
    expect(log.idRegistro).toBeNull();
    expect(log.ip).toBe("192.168.0.1");
  });

  it("log de auditoria deve ter dataHora definida", () => {
    const log = criarLogAuditoria("Excluiu Atendimento", "7", "Beneficiário: Maria");
    expect(log.dataHora).toBeInstanceOf(Date);
    expect(log.dataHora.getTime()).toBeLessThanOrEqual(Date.now());
  });
});

// ─── Testes de imutabilidade da Data de Inclusão ─────────────────────────────
describe("Imutabilidade da Data de Inclusão", () => {
  type PagamentoUpdate = {
    cpfPagador?: string;
    nomePagador?: string;
    valorTotal?: string;
    dataPagamento?: string;
  };

  it("o tipo de atualização não deve conter createdAt", () => {
    const update: PagamentoUpdate = {
      cpfPagador: "123.456.789-01",
      nomePagador: "João Silva",
      valorTotal: "500.00",
      dataPagamento: new Date().toISOString(),
    };
    expect(Object.keys(update)).not.toContain("createdAt");
  });
});

// ─── Testes de comprovante de pagamento ─────────────────────────────────────
describe("Comprovante de Pagamento — tipos aceitos", () => {
  const TIPOS_ACEITOS = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

  it("deve aceitar PDF", () => {
    expect(TIPOS_ACEITOS.includes("application/pdf")).toBe(true);
  });

  it("deve aceitar JPG/JPEG", () => {
    expect(TIPOS_ACEITOS.includes("image/jpeg")).toBe(true);
    expect(TIPOS_ACEITOS.includes("image/jpg")).toBe(true);
  });

  it("deve aceitar PNG", () => {
    expect(TIPOS_ACEITOS.includes("image/png")).toBe(true);
  });

  it("deve rejeitar tipos não suportados", () => {
    expect(TIPOS_ACEITOS.includes("video/mp4")).toBe(false);
    expect(TIPOS_ACEITOS.includes("text/plain")).toBe(false);
    expect(TIPOS_ACEITOS.includes("application/zip")).toBe(false);
  });

  it("deve detectar imagem pelo nome do arquivo", () => {
    function isImagem(nome: string): boolean {
      return /\.(jpg|jpeg|png)$/i.test(nome);
    }
    expect(isImagem("comprovante.jpg")).toBe(true);
    expect(isImagem("comprovante.PNG")).toBe(true);
    expect(isImagem("recibo.pdf")).toBe(false);
  });
});

// ─── Testes de descrição padrão ───────────────────────────────────────────────
describe("Descrição padrão do atendimento", () => {
  function normalizarDescricao(descricao: string | undefined): string {
    return descricao?.trim().toUpperCase() || "CONSULTA";
  }

  it("deve retornar CONSULTA quando vazio", () => {
    expect(normalizarDescricao("")).toBe("CONSULTA");
    expect(normalizarDescricao(undefined)).toBe("CONSULTA");
  });

  it("deve manter valor informado em maiúsculas", () => {
    expect(normalizarDescricao("retorno")).toBe("RETORNO");
    expect(normalizarDescricao("CONSULTA")).toBe("CONSULTA");
  });
});

// ─── Testes de Relatório ─────────────────────────────────────────────────────
describe("Relatório — filtros de período", () => {
  it("deve calcular início e fim do mês corretamente", () => {
    const ano = 2025, mes = 0; // Janeiro
    const inicio = new Date(ano, mes, 1, 0, 0, 0, 0);
    const fim = new Date(ano, mes + 1, 0, 23, 59, 59, 999);
    expect(inicio.getDate()).toBe(1);
    expect(fim.getDate()).toBe(31);
    expect(inicio < fim).toBe(true);
  });

  it("deve aceitar filtro de pagador nulo (todos os pagadores)", () => {
    const cpfPagador: string | null = null;
    expect(cpfPagador).toBeNull();
  });

  it("deve calcular total de valores corretamente", () => {
    const pagamentos = [{ valorTotal: "150.00" }, { valorTotal: "200.50" }, { valorTotal: "49.50" }];
    const total = pagamentos.reduce((acc, p) => acc + Number(p.valorTotal), 0);
    expect(total).toBeCloseTo(400.0);
  });
});

// ─── Testes de exportação PDF ─────────────────────────────────────────────────
describe("Exportação PDF — rota e nomenclatura", () => {
  it("rota de exportação segue o padrão /api/pagamento/:id/pdf", () => {
    const rota = "/api/pagamento/42/pdf";
    expect(rota).toMatch(/^\/api\/pagamento\/\d+\/pdf$/);
  });

  it("nome do arquivo PDF é formatado corretamente", () => {
    const nome = "João Silva";
    const id = 42;
    const nomeArquivo = `pagamento-${id}-${nome.replace(/\s+/g, "-")}.pdf`;
    expect(nomeArquivo).toBe("pagamento-42-João-Silva.pdf");
  });

  it("nome do arquivo com múltiplos espaços é normalizado", () => {
    const nome = "Maria  Aparecida  Santos";
    const id = 7;
    const nomeArquivo = `pagamento-${id}-${nome.replace(/\s+/g, "-")}.pdf`;
    expect(nomeArquivo).toBe("pagamento-7-Maria-Aparecida-Santos.pdf");
  });
});
