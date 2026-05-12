import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import { AutocompleteField } from "@/components/AutocompleteField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  ArrowLeft, Save, AlertCircle, CheckCircle2, Upload, X, FileText,
  Receipt, Lock, Unlock, Loader2,
} from "lucide-react";
import { maskCpf, formatCurrency, formatDate } from "@/lib/formatters";
import { useAutocompleteBeneficiario } from "@/hooks/useAutocomplete";

function toDateInputValue(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0];
}

export default function AtendimentoForm() {
  const params = useParams<{ pagamentoId: string; atendimentoId?: string }>();
  const pagamentoId = parseInt(params.pagamentoId);
  const atendimentoId = params.atendimentoId && params.atendimentoId !== "novo"
    ? parseInt(params.atendimentoId)
    : null;
  const isEdit = atendimentoId !== null;
  const [, navigate] = useLocation();

  // Campos principais
  const [cpfBeneficiario, setCpfBeneficiario] = useState("");
  const [nomeBeneficiario, setNomeBeneficiario] = useState("");
  const [dataConsulta, setDataConsulta] = useState(toDateInputValue(new Date()));
  const [descricao, setDescricao] = useState("CONSULTA");
  const [valorConsulta, setValorConsulta] = useState("");

  // Upload do recibo
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [pdfJaAnexado, setPdfJaAnexado] = useState(false);

  // Recibo Receita Saúde
  const [reciboEmitido, setReciboEmitido] = useState(false);
  const [reciboNumero, setReciboNumero] = useState("");
  const [reciboData, setReciboData] = useState("");
  const [salvandoRecibo, setSalvandoRecibo] = useState(false);
  const [extraindo, setExtraindo] = useState(false);

  const autocomplete = useAutocompleteBeneficiario();
  const utils = trpc.useUtils();

  const { data: pagamento } = trpc.pagamentos.buscar.useQuery(
    { id: pagamentoId },
    { enabled: !isNaN(pagamentoId) }
  );

  const { data: atendimento, refetch: refetchAtendimentos } = trpc.atendimentos.listarPorPagamento.useQuery(
    { pagamentoId },
    { enabled: !isNaN(pagamentoId) }
  );

  const atendimentoAtual = atendimento?.find((a) => a.id === atendimentoId);

  useEffect(() => {
    if (atendimentoAtual) {
      setCpfBeneficiario(atendimentoAtual.cpfBeneficiario);
      setNomeBeneficiario(atendimentoAtual.nomeBeneficiario);
      setDataConsulta(toDateInputValue(atendimentoAtual.dataConsulta));
      setDescricao(atendimentoAtual.descricao);
      setValorConsulta(
        Number(atendimentoAtual.valorConsulta).toLocaleString("pt-BR", { minimumFractionDigits: 2 })
      );
      setPdfJaAnexado(!!atendimentoAtual.arquivoKey);
      setReciboEmitido(!!atendimentoAtual.reciboReceitaEmitido);
      setReciboNumero(atendimentoAtual.reciboReceitaNumero ?? "");
      setReciboData(toDateInputValue(atendimentoAtual.reciboReceitaData));
    }
  }, [atendimentoAtual]);

  // Cálculo de validação de soma
  const outrosAtendimentos = (atendimento ?? []).filter((a) =>
    isEdit ? a.id !== atendimentoId : true
  );
  const somaOutros = outrosAtendimentos.reduce((acc, a) => acc + Number(a.valorConsulta), 0);
  const valorAtual = parseFloat(valorConsulta.replace(/\./g, "").replace(",", ".")) || 0;
  const somaTotal = somaOutros + valorAtual;
  const valorTotalPagamento = Number(pagamento?.valorTotal ?? 0);
  const diferenca = Math.abs(somaTotal - valorTotalPagamento);
  const somaOk = diferenca < 0.01;
  const somaExcede = somaTotal > valorTotalPagamento + 0.01;

  // Determina se o PDF está disponível (já anexado ou sendo enviado agora)
  const temPdf = pdfJaAnexado || !!pdfFile;

  const criar = trpc.atendimentos.criar.useMutation({
    onSuccess: async (data) => {
      if (pdfFile) await handleUploadPdf(data.id);
      utils.pagamentos.buscar.invalidate({ id: pagamentoId });
      toast.success("Atendimento criado com sucesso!");
      navigate(`/pagamento/${pagamentoId}`);
    },
    onError: (e) => toast.error(e.message || "Erro ao criar atendimento"),
  });

  const atualizar = trpc.atendimentos.atualizar.useMutation({
    onSuccess: async () => {
      if (pdfFile && atendimentoId) await handleUploadPdf(atendimentoId);
      utils.pagamentos.buscar.invalidate({ id: pagamentoId });
      toast.success("Atendimento atualizado!");
      navigate(`/pagamento/${pagamentoId}`);
    },
    onError: (e) => toast.error(e.message || "Erro ao atualizar atendimento"),
  });

  const uploadPdf = trpc.atendimentos.uploadPdf.useMutation({
    onError: () => toast.error("Erro ao fazer upload do PDF"),
  });

  const marcarRecibo = trpc.atendimentos.marcarReciboReceita.useMutation({
    onSuccess: () => {
      refetchAtendimentos();
      toast.success(reciboEmitido ? "Recibo Receita Saúde desmarcado." : "Recibo Receita Saúde marcado como emitido!");
    },
    onError: (e) => toast.error(e.message || "Erro ao salvar status do recibo"),
  });

  async function handleUploadPdf(id: number) {
    if (!pdfFile) return;
    setUploadingPdf(true);
    setExtraindo(true);
    try {
      const buffer = await pdfFile.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      const base64 = btoa(binary);
      const result = await uploadPdf.mutateAsync({
        atendimentoId: id,
        fileName: pdfFile.name,
        fileBase64: base64,
        mimeType: pdfFile.type as "application/pdf" | "image/jpeg" | "image/png",
        dispositivo: navigator.userAgent.substring(0, 200),
      });
      setPdfJaAnexado(true);
      // Preencher campos automaticamente se LLM extraiu dados
      if (result.dadosExtraidos?.numero || result.dadosExtraidos?.data) {
        if (result.dadosExtraidos.numero) setReciboNumero(result.dadosExtraidos.numero);
        if (result.dadosExtraidos.data) setReciboData(toDateInputValue(result.dadosExtraidos.data));
        setReciboEmitido(true);
        toast.success("Dados do Recibo Receita Saúde extraídos automaticamente!", { duration: 4000 });
      }
    } finally {
      setUploadingPdf(false);
      setExtraindo(false);
    }
  }

  async function handleSalvarRecibo() {
    if (!atendimentoId) return;
    setSalvandoRecibo(true);
    try {
      await marcarRecibo.mutateAsync({
        atendimentoId,
        emitido: !reciboEmitido,
        numero: reciboNumero || null,
        data: reciboData || null,
        dispositivo: navigator.userAgent.substring(0, 200),
      });
      setReciboEmitido(!reciboEmitido);
    } finally {
      setSalvandoRecibo(false);
    }
  }

  async function handleSalvarDadosRecibo() {
    if (!atendimentoId || !reciboEmitido) return;
    setSalvandoRecibo(true);
    try {
      await marcarRecibo.mutateAsync({
        atendimentoId,
        emitido: true,
        numero: reciboNumero || null,
        data: reciboData || null,
        dispositivo: navigator.userAgent.substring(0, 200),
      });
      toast.success("Dados do recibo salvos!");
    } finally {
      setSalvandoRecibo(false);
    }
  }

  const handleValorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) { setValorConsulta(""); return; }
    const num = parseInt(raw) / 100;
    setValorConsulta(num.toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpfBeneficiario || !nomeBeneficiario || !valorConsulta || !dataConsulta) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    const valorNum = parseFloat(valorConsulta.replace(/\./g, "").replace(",", "."));
    if (isNaN(valorNum) || valorNum <= 0) {
      toast.error("Informe um valor válido");
      return;
    }
    if (somaExcede) {
      toast.error(`Soma das consultas (${formatCurrency(somaTotal)}) excede o valor total do pagamento (${formatCurrency(valorTotalPagamento)})`);
      return;
    }
    const dispositivo = navigator.userAgent.substring(0, 200);
    const payload = {
      cpfBeneficiario,
      nomeBeneficiario,
      dataConsulta: new Date(dataConsulta + "T12:00:00").toISOString(),
      descricao: descricao || "CONSULTA",
      valorConsulta: valorNum.toFixed(2),
      dispositivo,
    };
    if (isEdit && atendimentoId) {
      atualizar.mutate({ id: atendimentoId, ...payload });
    } else {
      criar.mutate({ pagamentoId, ...payload });
    }
  };

  const isLoading = criar.isPending || atualizar.isPending || uploadingPdf;

  return (
    <AppLayout>
      <div className="container pt-5 pb-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(`/pagamento/${pagamentoId}`)}
            className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isEdit ? "Editar Atendimento" : "Novo Atendimento"}
            </h2>
            {pagamento && (
              <p className="text-xs text-muted-foreground">
                Pagamento de {pagamento.nomePagador} — {formatCurrency(Number(pagamento.valorTotal))}
              </p>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Autocomplete Beneficiário */}
          <div className="card-premium p-4">
            <AutocompleteField
              label="Dados do Beneficiário"
              cpfValue={cpfBeneficiario}
              nomeValue={nomeBeneficiario}
              onCpfChange={(v) => setCpfBeneficiario(maskCpf(v))}
              onNomeChange={setNomeBeneficiario}
              sugestoes={autocomplete.sugestoes}
              openCpf={autocomplete.open}
              openNome={autocomplete.open}
              setOpenCpf={autocomplete.setOpen}
              setOpenNome={autocomplete.setOpen}
              onCpfInput={(v) => autocomplete.handleChange(v)}
              onNomeInput={(v) => autocomplete.handleChange(v)}
              onSelect={(s) => {
                setCpfBeneficiario(s.cpf);
                setNomeBeneficiario(s.nome ?? "");
                autocomplete.setOpen(false);
              }}
            />
          </div>

          {/* Dados da Consulta */}
          <div className="card-premium p-4 space-y-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Dados da Consulta
            </p>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Data da Consulta</Label>
              <Input
                type="date"
                value={dataConsulta}
                onChange={(e) => setDataConsulta(e.target.value)}
                className="h-11 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Descrição</Label>
              <Input
                value={descricao}
                onChange={(e) => setDescricao(e.target.value.toUpperCase())}
                placeholder="CONSULTA"
                className="h-11 text-sm font-medium"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Valor da Consulta (R$)</Label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">
                  R$
                </span>
                <Input
                  value={valorConsulta}
                  onChange={handleValorChange}
                  placeholder="0,00"
                  className="pl-10 h-11 text-sm font-semibold"
                  inputMode="numeric"
                />
              </div>
            </div>
          </div>

          {/* Validação de soma */}
          {valorAtual > 0 && pagamento && (
            <div className={`rounded-xl p-3.5 flex items-center gap-3 ${
              somaOk
                ? "bg-green-50 border border-green-200"
                : somaExcede
                ? "bg-red-50 border border-red-200"
                : "bg-amber-50 border border-amber-200"
            }`}>
              {somaOk ? (
                <CheckCircle2 size={18} className="text-green-600 flex-shrink-0" />
              ) : (
                <AlertCircle size={18} className={somaExcede ? "text-red-600 flex-shrink-0" : "text-amber-600 flex-shrink-0"} />
              )}
              <div>
                <p className={`text-xs font-semibold ${somaOk ? "text-green-700" : somaExcede ? "text-red-700" : "text-amber-700"}`}>
                  {somaOk
                    ? "Valores conferem perfeitamente"
                    : somaExcede
                    ? "Valor excede o total do pagamento"
                    : "Falta alocar valor"}
                </p>
                <p className={`text-xs ${somaOk ? "text-green-600" : somaExcede ? "text-red-600" : "text-amber-600"}`}>
                  Soma: {formatCurrency(somaTotal)} / Total: {formatCurrency(valorTotalPagamento)}
                  {!somaOk && ` (diferença: ${formatCurrency(Math.abs(valorTotalPagamento - somaTotal))})`}
                </p>
              </div>
            </div>
          )}

          {/* Upload PDF do Recibo */}
          <div className="card-premium p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Arquivo do Recibo (PDF)
            </p>
            {pdfFile ? (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileText size={16} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{pdfFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(pdfFile.size / 1024).toFixed(0)} KB</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfFile(null)}
                  className="w-7 h-7 rounded-lg bg-muted-foreground/10 flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all">
                <Upload size={22} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground text-center">
                  Toque para selecionar o PDF do recibo
                </p>
                <p className="text-xs text-muted-foreground/60">Opcional — pode ser adicionado depois</p>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      if (file.size > 16 * 1024 * 1024) {
                        toast.error("Arquivo muito grande. Máximo 16MB.");
                        return;
                      }
                      setPdfFile(file);
                    }
                  }}
                />
              </label>
            )}
            {isEdit && atendimentoAtual?.arquivoUrl && !pdfFile && (
              <a
                href={atendimentoAtual.arquivoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-xs text-primary"
              >
                <FileText size={13} />
                Ver PDF atual: {atendimentoAtual.arquivoNome ?? "recibo.pdf"}
              </a>
            )}
          </div>

          {/* ── Recibo Receita Saúde ─────────────────────────────────── */}
          {isEdit && (
            <div className={`card-premium p-4 space-y-4 ${!temPdf ? "opacity-60" : ""}`}>
              {/* Cabeçalho da seção */}
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  reciboEmitido ? "bg-green-100" : "bg-amber-100"
                }`}>
                  <Receipt size={16} className={reciboEmitido ? "text-green-600" : "text-amber-600"} />
                </div>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Recibo Receita Saúde
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {temPdf
                      ? reciboEmitido
                        ? "Emitido — dados registrados"
                        : "Pendente de emissão"
                      : "Anexe o PDF do recibo para habilitar"}
                  </p>
                </div>
                {!temPdf ? (
                  <Lock size={15} className="text-muted-foreground" />
                ) : (
                  <Unlock size={15} className="text-green-600" />
                )}
              </div>

              {/* Bloqueado: sem PDF */}
              {!temPdf && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-center gap-2">
                  <AlertCircle size={15} className="text-amber-600 flex-shrink-0" />
                  <p className="text-xs text-amber-700">
                    Anexe o PDF do recibo da Receita Federal acima para habilitar esta seção.
                  </p>
                </div>
              )}

              {/* Habilitado: com PDF */}
              {temPdf && (
                <>
                  {extraindo && (
                    <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-center gap-2">
                      <Loader2 size={15} className="text-blue-600 animate-spin flex-shrink-0" />
                      <p className="text-xs text-blue-700">
                        Extraindo dados do recibo automaticamente via IA...
                      </p>
                    </div>
                  )}

                  {/* Toggle emitido */}
                  <button
                    type="button"
                    onClick={handleSalvarRecibo}
                    disabled={salvandoRecibo}
                    className={`w-full flex items-center justify-between p-3.5 rounded-xl border-2 transition-all ${
                      reciboEmitido
                        ? "bg-green-50 border-green-400 text-green-800"
                        : "bg-muted border-border text-foreground hover:border-primary/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {reciboEmitido ? (
                        <CheckCircle2 size={18} className="text-green-600" />
                      ) : (
                        <div className="w-[18px] h-[18px] rounded-full border-2 border-muted-foreground" />
                      )}
                      <span className="text-sm font-semibold">
                        {reciboEmitido ? "Recibo emitido na Receita Federal" : "Marcar como emitido"}
                      </span>
                    </div>
                    {salvandoRecibo && <Loader2 size={15} className="animate-spin" />}
                  </button>

                  {/* Campos de número e data — visíveis quando emitido */}
                  {reciboEmitido && (
                    <div className="space-y-3 pt-1">
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Número do Recibo</Label>
                        <Input
                          value={reciboNumero}
                          onChange={(e) => setReciboNumero(e.target.value)}
                          placeholder="Ex: 2024-123456"
                          className="h-11 text-sm font-mono"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs text-muted-foreground">Data de Emissão</Label>
                        <Input
                          type="date"
                          value={reciboData}
                          onChange={(e) => setReciboData(e.target.value)}
                          className="h-11 text-sm"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSalvarDadosRecibo}
                        disabled={salvandoRecibo}
                        className="w-full h-9 text-xs gap-1.5"
                      >
                        {salvandoRecibo ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Save size={13} />
                        )}
                        Salvar dados do recibo
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          <Button
            type="submit"
            className="w-full h-12 text-sm font-semibold gap-2 rounded-xl"
            disabled={isLoading || somaExcede}
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                {uploadingPdf ? "Enviando PDF..." : "Salvando..."}
              </span>
            ) : (
              <>
                <Save size={16} />
                {isEdit ? "Salvar Alterações" : "Criar Atendimento"}
              </>
            )}
          </Button>
        </form>
      </div>
    </AppLayout>
  );
}
