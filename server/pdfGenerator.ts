import PDFDocument from "pdfkit";

interface AtendimentoPdf {
  id: number;
  nomeBeneficiario: string;
  cpfBeneficiario: string;
  dataConsulta: Date | string;
  descricao: string;
  valorConsulta: string | number;
  arquivoUrl?: string | null;
  arquivoNome?: string | null;
  reciboReceitaEmitido?: number | boolean | null;
  reciboReceitaNumero?: string | null;
  reciboReceitaData?: Date | string | null;
}

interface PagamentoPdf {
  id: number;
  nomePagador: string;
  cpfPagador: string;
  valorTotal: string | number;
  dataPagamento: Date | string;
  createdAt: Date | string;
  comprovanteUrl?: string | null;
  comprovanteNome?: string | null;
  observacoes?: string | null;
  atendimentos: AtendimentoPdf[];
}

function formatCurrency(value: string | number): string {
  return Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("pt-BR");
}

function formatCpf(cpf: string): string {
  const digits = cpf.replace(/\D/g, "");
  if (digits.length === 11) {
    return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  return cpf;
}

export async function gerarPdfPagamento(pagamento: PagamentoPdf): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: "A4" });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    // ── Cores ──────────────────────────────────────────────────────────────
    const AZUL = "#1e3a5f";
    const AZUL_CLARO = "#2563eb";
    const CINZA = "#64748b";
    const CINZA_CLARO = "#f1f5f9";
    const PRETO = "#0f172a";

    // ── Cabeçalho ──────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 80).fill(AZUL);
    doc.fillColor("white").fontSize(22).font("Helvetica-Bold")
      .text("Recibo Saúde", 50, 22);
    doc.fillColor("white").fontSize(10).font("Helvetica")
      .text("Gestão de Pagamentos e Recibos", 50, 50);
    doc.fillColor("white").fontSize(9).font("Helvetica")
      .text(`Emitido em: ${new Date().toLocaleString("pt-BR")}`, 50, 62);

    // ID do pagamento no canto direito
    doc.fillColor("white").fontSize(11).font("Helvetica-Bold")
      .text(`Pagamento #${pagamento.id}`, 0, 35, { align: "right", width: doc.page.width - 50 });

    doc.moveDown(3);

    // ── Dados do Pagador ───────────────────────────────────────────────────
    const y1 = 100;
    doc.rect(50, y1, doc.page.width - 100, 22).fill(AZUL_CLARO);
    doc.fillColor("white").fontSize(11).font("Helvetica-Bold")
      .text("DADOS DO PAGADOR", 58, y1 + 6);

    const y2 = y1 + 30;
    doc.rect(50, y2, doc.page.width - 100, 70).fill(CINZA_CLARO);

    doc.fillColor(CINZA).fontSize(8).font("Helvetica")
      .text("NOME", 60, y2 + 10);
    doc.fillColor(PRETO).fontSize(12).font("Helvetica-Bold")
      .text(pagamento.nomePagador, 60, y2 + 20);

    doc.fillColor(CINZA).fontSize(8).font("Helvetica")
      .text("CPF", 60, y2 + 40);
    doc.fillColor(PRETO).fontSize(10).font("Helvetica")
      .text(formatCpf(pagamento.cpfPagador), 60, y2 + 50);

    doc.fillColor(CINZA).fontSize(8).font("Helvetica")
      .text("DATA DO PAGAMENTO", 250, y2 + 10);
    doc.fillColor(PRETO).fontSize(10).font("Helvetica")
      .text(formatDate(pagamento.dataPagamento), 250, y2 + 20);

    doc.fillColor(CINZA).fontSize(8).font("Helvetica")
      .text("DATA DE INCLUSÃO", 250, y2 + 40);
    doc.fillColor(PRETO).fontSize(10).font("Helvetica")
      .text(formatDate(pagamento.createdAt), 250, y2 + 50);

    // Valor total — destaque
    doc.rect(doc.page.width - 180, y2, 130, 70).fill(AZUL);
    doc.fillColor("white").fontSize(8).font("Helvetica")
      .text("VALOR TOTAL PAGO", doc.page.width - 175, y2 + 12);
    doc.fillColor("white").fontSize(16).font("Helvetica-Bold")
      .text(formatCurrency(pagamento.valorTotal), doc.page.width - 175, y2 + 28, { width: 120 });

    // ── Comprovante ────────────────────────────────────────────────────────
    const y3 = y2 + 80;
    if (pagamento.comprovanteUrl) {
      doc.rect(50, y3, doc.page.width - 100, 22).fill("#0f766e");
      doc.fillColor("white").fontSize(11).font("Helvetica-Bold")
        .text("COMPROVANTE DE PAGAMENTO", 58, y3 + 6);

      doc.rect(50, y3 + 22, doc.page.width - 100, 30).fill("#f0fdf4");
      doc.fillColor(CINZA).fontSize(9).font("Helvetica")
        .text("Arquivo: ", 60, y3 + 32);
      doc.fillColor(AZUL_CLARO).fontSize(9).font("Helvetica")
        .text(pagamento.comprovanteNome ?? "comprovante", 100, y3 + 32);
      doc.fillColor(CINZA).fontSize(8).font("Helvetica")
        .text(`URL: ${pagamento.comprovanteUrl}`, 60, y3 + 44, { width: doc.page.width - 120 });
    }

    // ── Observações ─────────────────────────────────────────────────────────
    let y4base = pagamento.comprovanteUrl ? y3 + 62 : y3 + 10;
    if (pagamento.observacoes && pagamento.observacoes.trim()) {
      const obsText = pagamento.observacoes.trim();
      const lineCount = Math.ceil(obsText.length / 80);
      const obsHeight = Math.max(50, lineCount * 14 + 32);
      doc.rect(50, y4base, doc.page.width - 100, 22).fill("#7c3aed");
      doc.fillColor("white").fontSize(11).font("Helvetica-Bold")
        .text("OBSERVAÇÕES", 58, y4base + 6);
      doc.rect(50, y4base + 22, doc.page.width - 100, obsHeight - 22).fill("#faf5ff");
      doc.fillColor(PRETO).fontSize(10).font("Helvetica")
        .text(obsText, 60, y4base + 32, { width: doc.page.width - 120 });
      y4base += obsHeight + 10;
    }
    // ── Atendimentos ───────────────────────────────────────────────────────
    const y4 = y4base;
    doc.rect(50, y4, doc.page.width - 100, 22).fill(AZUL_CLARO);
    doc.fillColor("white").fontSize(11).font("Helvetica-Bold")
      .text(`ATENDIMENTOS (${pagamento.atendimentos.length})`, 58, y4 + 6);

    let yAt = y4 + 30;

    if (pagamento.atendimentos.length === 0) {
      doc.rect(50, yAt, doc.page.width - 100, 30).fill(CINZA_CLARO);
      doc.fillColor(CINZA).fontSize(10).font("Helvetica")
        .text("Nenhum atendimento vinculado.", 60, yAt + 10);
      yAt += 40;
    } else {
      for (let i = 0; i < pagamento.atendimentos.length; i++) {
        const at = pagamento.atendimentos[i];
        const bgColor = i % 2 === 0 ? CINZA_CLARO : "white";

        // Verificar se precisa de nova página
        if (yAt + 90 > doc.page.height - 80) {
          doc.addPage();
          yAt = 50;
        }

        doc.rect(50, yAt, doc.page.width - 100, 80).fill(bgColor);

        // Número do atendimento
        doc.rect(50, yAt, 30, 80).fill(AZUL);
        doc.fillColor("white").fontSize(12).font("Helvetica-Bold")
          .text(String(i + 1), 50, yAt + 30, { width: 30, align: "center" });

        // Dados
        doc.fillColor(CINZA).fontSize(8).font("Helvetica")
          .text("BENEFICIÁRIO", 90, yAt + 8);
        doc.fillColor(PRETO).fontSize(11).font("Helvetica-Bold")
          .text(at.nomeBeneficiario, 90, yAt + 18);

        doc.fillColor(CINZA).fontSize(8).font("Helvetica")
          .text("CPF", 90, yAt + 36);
        doc.fillColor(PRETO).fontSize(9).font("Helvetica")
          .text(formatCpf(at.cpfBeneficiario), 90, yAt + 46);

        doc.fillColor(CINZA).fontSize(8).font("Helvetica")
          .text("DATA DA CONSULTA", 250, yAt + 8);
        doc.fillColor(PRETO).fontSize(9).font("Helvetica")
          .text(formatDate(at.dataConsulta), 250, yAt + 18);

        doc.fillColor(CINZA).fontSize(8).font("Helvetica")
          .text("DESCRIÇÃO", 250, yAt + 36);
        doc.fillColor(PRETO).fontSize(9).font("Helvetica")
          .text(at.descricao || "CONSULTA", 250, yAt + 46);

        // Valor
        doc.rect(doc.page.width - 150, yAt, 100, 80).fill(AZUL);
        doc.fillColor("white").fontSize(8).font("Helvetica")
          .text("VALOR", doc.page.width - 145, yAt + 20);
        doc.fillColor("white").fontSize(13).font("Helvetica-Bold")
          .text(formatCurrency(at.valorConsulta), doc.page.width - 145, yAt + 34, { width: 90 });

        // Status Recibo Receita Saúde
        const emitido = at.reciboReceitaEmitido === 1 || at.reciboReceitaEmitido === true;
        const statusLabel = emitido
          ? `✓ Recibo Receita Saúde: EMITIDO${at.reciboReceitaNumero ? ` #${at.reciboReceitaNumero}` : ""}${at.reciboReceitaData ? ` em ${formatDate(at.reciboReceitaData)}` : ""}`
          : "⚠ Recibo Receita Saúde: PENDENTE";
        doc.fillColor(emitido ? "#16a34a" : "#b45309").fontSize(7).font("Helvetica-Bold")
          .text(statusLabel, 90, yAt + 56, { width: 310 });
        // PDF do recibo
        if (at.arquivoUrl) {
          doc.fillColor(CINZA).fontSize(7).font("Helvetica")
            .text(`Recibo: ${at.arquivoNome ?? "arquivo"}`, 90, yAt + 66, { width: 300 });
        }

        yAt += 88;
      }
    }

    // ── Rodapé ─────────────────────────────────────────────────────────────
    const yFooter = doc.page.height - 50;
    doc.rect(0, yFooter, doc.page.width, 50).fill(AZUL);
    doc.fillColor("white").fontSize(8).font("Helvetica")
      .text(
        `Recibo Saúde — Documento gerado automaticamente em ${new Date().toLocaleString("pt-BR")}`,
        50,
        yFooter + 18,
        { align: "center", width: doc.page.width - 100 }
      );

    doc.end();
  });
}
