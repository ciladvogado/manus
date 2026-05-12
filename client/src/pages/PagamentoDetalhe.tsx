import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  FileText,
  Calendar,
  CreditCard,
  User,
  AlertCircle,
  CheckCircle2,
  Paperclip,
  Eye,
  Download,
  Receipt,
  MessageSquare,
} from "lucide-react";
import { ComprovanteUpload } from "@/components/ComprovanteUpload";
import { formatCurrency, formatDate, formatCpf, formatDateTime } from "@/lib/formatters";

export default function PagamentoDetalhe() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id);
  const [, navigate] = useLocation();
  const [deleteAtId, setDeleteAtId] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.pagamentos.buscar.useQuery({ id }, { enabled: !isNaN(id) });

  const excluirAt = trpc.atendimentos.excluir.useMutation({
    onSuccess: () => {
      utils.pagamentos.buscar.invalidate({ id });
      toast.success("Atendimento excluído");
      setDeleteAtId(null);
    },
    onError: () => toast.error("Erro ao excluir atendimento"),
  });

  if (isLoading) {
    return (
      <AppLayout>
        <div className="container pt-5 space-y-4">
          <div className="h-8 bg-muted rounded-xl animate-pulse w-1/3" />
          <div className="h-32 bg-muted rounded-xl animate-pulse" />
          <div className="h-24 bg-muted rounded-xl animate-pulse" />
        </div>
      </AppLayout>
    );
  }

  if (!data) {
    return (
      <AppLayout>
        <div className="container pt-12 text-center">
          <p className="text-muted-foreground">Pagamento não encontrado.</p>
          <Button className="mt-4" onClick={() => navigate("/")}>Voltar</Button>
        </div>
      </AppLayout>
    );
  }

  const atendimentos = data.atendimentos ?? [];
  const somaConsultas = atendimentos.reduce((acc, a) => acc + Number(a.valorConsulta), 0);
  const valorTotal = Number(data.valorTotal);
  const diferenca = Math.abs(somaConsultas - valorTotal);
  const somaOk = diferenca < 0.01;
  const dispositivo = navigator.userAgent.substring(0, 200);

  return (
    <AppLayout>
      <div className="container pt-5 pb-6 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold text-foreground truncate">{data.nomePagador}</h2>
            <p className="text-xs text-muted-foreground">Detalhe do Pagamento #{data.id}</p>
          </div>
          <a
            href={`/api/pagamento/${id}/pdf`}
            target="_blank"
            rel="noopener noreferrer"
            title="Exportar PDF"
            className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors"
          >
            <Download size={16} />
          </a>
          <Link href={`/pagamento/${id}/editar`}>
            <button className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
              <Edit2 size={16} />
            </button>
          </Link>
        </div>

        {/* Pagamento card */}
        <div className="card-premium p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Dados do Pagamento
            </p>
            <span className="text-xl font-bold text-primary">{formatCurrency(valorTotal)}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="flex items-start gap-2">
              <CreditCard size={14} className="text-muted-foreground mt-0.5" />
              <div>
                <p className="text-[10px] text-muted-foreground">CPF</p>
                <p className="text-xs font-medium">{formatCpf(data.cpfPagador)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Calendar size={14} className="text-muted-foreground mt-0.5" />
              <div>
                <p className="text-[10px] text-muted-foreground">Pagamento</p>
                <p className="text-xs font-medium">{formatDate(data.dataPagamento)}</p>
              </div>
            </div>
            <div className="flex items-start gap-2 col-span-2">
              <User size={14} className="text-muted-foreground mt-0.5" />
              <div>
                <p className="text-[10px] text-muted-foreground">Incluído em</p>
                <p className="text-xs font-medium">{formatDateTime(data.createdAt)}</p>
              </div>
            </div>
          </div>
          {/* Observações */}
          {data.observacoes && (
            <div className="pt-2 border-t border-border/50">
              <div className="flex items-start gap-2">
                <MessageSquare size={14} className="text-muted-foreground mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-[10px] text-muted-foreground mb-0.5">Observações</p>
                  <p className="text-xs text-foreground leading-relaxed whitespace-pre-wrap">{data.observacoes}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Comprovante de Pagamento */}
        <div className="card-premium p-4">
          <ComprovanteUpload
            pagamentoId={data.id}
            comprovanteUrl={data.comprovanteUrl}
            comprovanteNome={data.comprovanteNome}
          />
        </div>

        {/* Validação de soma */}
        <div className={`rounded-xl p-3.5 flex items-center gap-3 ${somaOk ? "bg-green-50 border border-green-200" : "bg-amber-50 border border-amber-200"}`}>
          {somaOk ? (
            <CheckCircle2 size={18} className="text-green-600 flex-shrink-0" />
          ) : (
            <AlertCircle size={18} className="text-amber-600 flex-shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold ${somaOk ? "text-green-700" : "text-amber-700"}`}>
              {somaOk ? "Valores conferem" : "Divergência nos valores"}
            </p>
            <p className={`text-xs ${somaOk ? "text-green-600" : "text-amber-600"}`}>
              Soma das consultas: {formatCurrency(somaConsultas)}
              {!somaOk && ` (diferença: ${formatCurrency(diferenca)})`}
            </p>
          </div>
        </div>

        {/* Atendimentos */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-foreground">
              Atendimentos ({atendimentos.length})
            </h3>
            <Link href={`/pagamento/${id}/atendimento/novo`}>
              <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs rounded-lg">
                <Plus size={14} />
                Adicionar
              </Button>
            </Link>
          </div>

          {atendimentos.length === 0 ? (
            <div className="card-premium p-6 text-center">
              <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                <FileText size={22} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">Nenhum atendimento</p>
              <p className="text-xs text-muted-foreground mb-4">
                Adicione os atendimentos vinculados a este pagamento
              </p>
              <Link href={`/pagamento/${id}/atendimento/novo`}>
                <Button size="sm" className="gap-1.5">
                  <Plus size={14} />
                  Primeiro Atendimento
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {atendimentos.map((a, idx) => (
                <div key={a.id} className="card-premium animate-slide-up">
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                          <span className="text-xs font-bold text-accent-foreground">{idx + 1}</span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{a.nomeBeneficiario}</p>
                          <p className="text-xs text-muted-foreground">{formatCpf(a.cpfBeneficiario)}</p>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-primary">{formatCurrency(Number(a.valorConsulta))}</p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Calendar size={11} />
                        {formatDate(a.dataConsulta)}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-medium">
                        {a.descricao}
                      </span>
                    </div>

                    {/* Badge Recibo Receita Saúde */}
                    <div className="mt-2">
                      {(a as any).reciboReceitaEmitido ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">
                          <Receipt size={9} />
                          Recibo Receita Saúde emitido
                          {(a as any).reciboReceitaNumero && (
                            <span className="text-green-600 font-mono ml-1">#{(a as any).reciboReceitaNumero}</span>
                          )}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          <AlertCircle size={9} />
                          Pendente Receita Saúde
                        </span>
                      )}
                    </div>
                    {/* PDF */}
                    {a.arquivoUrl && (
                      <a
                        href={a.arquivoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 mt-3 pt-3 border-t border-border/50 text-xs text-primary hover:text-primary/80 transition-colors"
                      >
                        <Eye size={13} />
                        <span className="truncate">{a.arquivoNome ?? "Ver PDF"}</span>
                      </a>
                    )}
                  </div>

                  <div className="px-4 pb-3 flex items-center gap-2 justify-end border-t border-border/30 pt-2">
                    {!a.arquivoUrl && (
                      <Link href={`/pagamento/${id}/atendimento/${a.id}/upload`}>
                        <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-1 px-2 rounded-lg hover:bg-muted">
                          <Paperclip size={12} />
                          Anexar PDF
                        </button>
                      </Link>
                    )}
                    <Link href={`/pagamento/${id}/atendimento/${a.id}/editar`}>
                      <button className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-1 px-2 rounded-lg hover:bg-muted">
                        <Edit2 size={12} />
                        Editar
                      </button>
                    </Link>
                    <button
                      onClick={() => setDeleteAtId(a.id)}
                      className="flex items-center gap-1.5 text-xs text-destructive/70 hover:text-destructive transition-colors py-1 px-2 rounded-lg hover:bg-destructive/5"
                    >
                      <Trash2 size={12} />
                      Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={deleteAtId !== null} onOpenChange={(o) => !o && setDeleteAtId(null)}>
        <AlertDialogContent className="mx-4 rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Atendimento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é irreversível. O atendimento e o PDF vinculado serão removidos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() =>
                deleteAtId !== null &&
                excluirAt.mutate({ id: deleteAtId, dispositivo })
              }
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
}
