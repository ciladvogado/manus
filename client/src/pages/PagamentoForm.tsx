import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import { AutocompleteField } from "@/components/AutocompleteField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, Save, Calendar, FileText } from "lucide-react";
import { maskCpf, formatDate } from "@/lib/formatters";
import { useAutocompletePagador } from "@/hooks/useAutocomplete";

function toDateInputValue(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toISOString().split("T")[0];
}

export default function PagamentoForm() {
  const params = useParams<{ id?: string }>();
  const isEdit = !!params.id && params.id !== "novo";
  const id = isEdit ? parseInt(params.id!) : null;
  const [, navigate] = useLocation();

  const [cpfPagador, setCpfPagador] = useState("");
  const [nomePagador, setNomePagador] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [dataPagamento, setDataPagamento] = useState(toDateInputValue(new Date()));
  const [dataInclusao, setDataInclusao] = useState<string>("");
  const [observacoes, setObservacoes] = useState("");

  const autocomplete = useAutocompletePagador();
  const utils = trpc.useUtils();

  const { data: pagamento, isLoading: loadingPagamento } = trpc.pagamentos.buscar.useQuery(
    { id: id! },
    { enabled: isEdit && id !== null }
  );

  useEffect(() => {
    if (pagamento) {
      setCpfPagador(pagamento.cpfPagador);
      setNomePagador(pagamento.nomePagador);
      setValorTotal(Number(pagamento.valorTotal).toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
      setDataPagamento(toDateInputValue(pagamento.dataPagamento));
      setDataInclusao(formatDate(pagamento.createdAt));
      setObservacoes(pagamento.observacoes ?? "");
    }
  }, [pagamento]);

  const criar = trpc.pagamentos.criar.useMutation({
    onSuccess: (data) => {
      utils.pagamentos.listar.invalidate();
      toast.success("Pagamento criado com sucesso!");
      navigate(`/pagamento/${data.id}`);
    },
    onError: (e) => toast.error(e.message || "Erro ao criar pagamento"),
  });

  const atualizar = trpc.pagamentos.atualizar.useMutation({
    onSuccess: () => {
      utils.pagamentos.listar.invalidate();
      utils.pagamentos.buscar.invalidate({ id: id! });
      toast.success("Pagamento atualizado com sucesso!");
      navigate(`/pagamento/${id}`);
    },
    onError: (e) => toast.error(e.message || "Erro ao atualizar pagamento"),
  });

  const handleValorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (!raw) { setValorTotal(""); return; }
    const num = parseInt(raw) / 100;
    setValorTotal(num.toLocaleString("pt-BR", { minimumFractionDigits: 2 }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cpfPagador || !nomePagador || !valorTotal || !dataPagamento) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    const valorNum = parseFloat(valorTotal.replace(/\./g, "").replace(",", "."));
    if (isNaN(valorNum) || valorNum <= 0) {
      toast.error("Informe um valor válido");
      return;
    }
    const dispositivo = navigator.userAgent.substring(0, 200);
    const payload = {
      cpfPagador,
      nomePagador,
      valorTotal: valorNum.toFixed(2),
      dataPagamento: new Date(dataPagamento + "T12:00:00").toISOString(),
      observacoes: observacoes.trim() || undefined,
      dispositivo,
    };
    if (isEdit && id) {
      atualizar.mutate({ id, ...payload });
    } else {
      criar.mutate(payload);
    }
  };

  const isLoading = criar.isPending || atualizar.isPending;

  return (
    <AppLayout>
      <div className="container pt-5 pb-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate(isEdit ? `/pagamento/${id}` : "/")}
            className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {isEdit ? "Editar Pagamento" : "Novo Pagamento"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {isEdit ? "Altere os dados do pagamento" : "Preencha os dados do pagador"}
            </p>
          </div>
        </div>

        {loadingPagamento ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Data de Inclusão (somente leitura) */}
            {isEdit && dataInclusao && (
              <div className="card-premium p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-accent/20 flex items-center justify-center">
                  <Calendar size={16} className="text-accent-foreground" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Data de Inclusão</p>
                  <p className="text-sm font-semibold text-foreground">{dataInclusao}</p>
                </div>
                <span className="ml-auto text-[10px] badge-gold px-2 py-0.5 rounded-full font-medium">
                  Imutável
                </span>
              </div>
            )}

            {/* Autocomplete Pagador */}
            <div className="card-premium p-4">
              <AutocompleteField
                label="Dados do Pagador"
                cpfValue={cpfPagador}
                nomeValue={nomePagador}
                onCpfChange={(v) => setCpfPagador(maskCpf(v))}
                onNomeChange={setNomePagador}
                sugestoes={autocomplete.sugestoes}
                openCpf={autocomplete.open}
                openNome={autocomplete.open}
                setOpenCpf={autocomplete.setOpen}
                setOpenNome={autocomplete.setOpen}
                onCpfInput={(v) => autocomplete.handleChange(v)}
                onNomeInput={(v) => autocomplete.handleChange(v)}
                onSelect={(s) => {
                  setCpfPagador(s.cpf);
                  setNomePagador(s.nome ?? "");
                  autocomplete.setOpen(false);
                }}
              />
            </div>

            {/* Valor e Data */}
            <div className="card-premium p-4 space-y-4">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Dados do Pagamento
              </p>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Valor Total Pago (R$)</Label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">
                    R$
                  </span>
                  <Input
                    value={valorTotal}
                    onChange={handleValorChange}
                    placeholder="0,00"
                    className="pl-10 h-11 text-sm font-semibold"
                    inputMode="numeric"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Data do Pagamento</Label>
                <Input
                  type="date"
                  value={dataPagamento}
                  onChange={(e) => setDataPagamento(e.target.value)}
                  className="h-11 text-sm"
                />
              </div>
            </div>

            {/* Observações */}
            <div className="card-premium p-4 space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-accent/20 flex items-center justify-center">
                  <FileText size={14} className="text-accent-foreground" />
                </div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Observações <span className="normal-case font-normal">(opcional)</span>
                </p>
              </div>
              <Textarea
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Ex: Reembolso parcial, Plano X, observação interna..."
                className="min-h-[88px] text-sm resize-none"
                maxLength={1000}
              />
              {observacoes.length > 0 && (
                <p className="text-[10px] text-muted-foreground text-right">{observacoes.length}/1000</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-12 text-sm font-semibold gap-2 rounded-xl"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  Salvando...
                </span>
              ) : (
                <>
                  <Save size={16} />
                  {isEdit ? "Salvar Alterações" : "Criar Pagamento"}
                </>
              )}
            </Button>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
