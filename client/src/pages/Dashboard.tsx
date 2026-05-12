import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import {
  Receipt, CheckCircle2, AlertCircle, FileText, TrendingUp,
  ChevronRight, Loader2, RefreshCw, ClipboardList,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formatters";

export default function Dashboard() {
  const [, navigate] = useLocation();
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  const { data: resumo, isLoading: loadingResumo, refetch: refetchResumo } =
    trpc.dashboard.resumo.useQuery();

  const { data: pendentesData, isLoading: loadingPendentes, refetch: refetchPendentes } =
    trpc.dashboard.pendentes.useQuery({ page, limit: LIMIT });
  const pendentes = pendentesData?.items;
  const totalFromData = pendentesData?.total ?? 0;

  const totalPendentes = resumo?.pendentes ?? 0;
  const totalPages = Math.ceil((totalFromData || totalPendentes) / LIMIT);

  function handleRefresh() {
    refetchResumo();
    refetchPendentes();
  }

  const pctEmitidos = resumo && resumo.totalAtendimentos > 0
    ? Math.round((resumo.emitidos / resumo.totalAtendimentos) * 100)
    : 0;

  return (
    <AppLayout>
      <div className="container pt-5 pb-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Dashboard</h1>
            <p className="text-xs text-muted-foreground">Visão geral e pendências</p>
          </div>
          <button
            onClick={handleRefresh}
            className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
          >
            <RefreshCw size={16} className="text-muted-foreground" />
          </button>
        </div>

        {/* Cards de resumo */}
        {loadingResumo ? (
          <div className="grid grid-cols-2 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="card-premium p-4 h-24 animate-pulse bg-muted rounded-2xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {/* Pendentes — destaque principal */}
              <div
                className="col-span-2 rounded-2xl p-4 flex items-center gap-4 cursor-pointer"
                style={{ background: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)" }}
                onClick={() => document.getElementById("lista-pendentes")?.scrollIntoView({ behavior: "smooth" })}
              >
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                  <AlertCircle size={24} className="text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-white/80 text-xs font-medium uppercase tracking-wider">
                    Faltam Emitir Recibo Receita Saúde
                  </p>
                  <p className="text-white text-3xl font-bold leading-tight">
                    {resumo?.pendentes ?? 0}
                  </p>
                  <p className="text-white/70 text-xs">
                    {resumo?.emitidos ?? 0} emitidos de {resumo?.totalAtendimentos ?? 0} consultas
                  </p>
                </div>
                <ChevronRight size={20} className="text-white/60" />
              </div>

              {/* Emitidos */}
              <div className="card-premium p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center">
                    <CheckCircle2 size={16} className="text-green-600" />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">Emitidos</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{resumo?.emitidos ?? 0}</p>
                <div className="w-full bg-muted rounded-full h-1.5">
                  <div
                    className="bg-green-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${pctEmitidos}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">{pctEmitidos}% concluído</p>
              </div>

              {/* Total de Pagamentos */}
              <div className="card-premium p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Receipt size={16} className="text-blue-600" />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">Pagamentos</p>
                </div>
                <p className="text-2xl font-bold text-foreground">{resumo?.totalPagamentos ?? 0}</p>
                <p className="text-xs text-muted-foreground">registros</p>
              </div>
            </div>

            {/* Valor total */}
            <div
              className="rounded-2xl p-4 flex items-center gap-4"
              style={{ background: "linear-gradient(135deg, #1e3a5f 0%, #2563eb 100%)" }}
            >
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
                <TrendingUp size={20} className="text-white" />
              </div>
              <div>
                <p className="text-white/70 text-xs font-medium uppercase tracking-wider">
                  Valor Total Gerenciado
                </p>
                <p className="text-white text-2xl font-bold">
                  {formatCurrency(Number(resumo?.valorTotal ?? 0))}
                </p>
              </div>
            </div>
          </>
        )}

        {/* Lista de pendências */}
        <div id="lista-pendentes" className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList size={16} className="text-destructive" />
              <h2 className="text-sm font-bold text-foreground">
                Pendências — Recibo Receita Saúde
              </h2>
            </div>
            {totalPendentes > 0 && (
              <span className="text-xs bg-destructive/10 text-destructive font-semibold px-2 py-0.5 rounded-full">
                {totalPendentes}
              </span>
            )}
          </div>

          {loadingPendentes ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 size={24} className="animate-spin text-muted-foreground" />
            </div>
          ) : !pendentes || pendentes.length === 0 ? (
            <div className="card-premium p-8 flex flex-col items-center gap-3 text-center">
              <div className="w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center">
                <CheckCircle2 size={28} className="text-green-600" />
              </div>
              <p className="text-sm font-semibold text-foreground">Tudo em dia!</p>
              <p className="text-xs text-muted-foreground">
                Todos os atendimentos possuem Recibo Receita Saúde emitido.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {pendentes.map((item) => (
                <div
                  key={item.id}
                  className="card-premium p-4 cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(`/pagamento/${item.pagamentoId}/atendimento/${item.id}`)}
                >
                  <div className="flex items-start gap-3">
                    {/* Ícone de status */}
                    <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Receipt size={16} className="text-amber-600" />
                    </div>

                    {/* Dados */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {item.nomeBeneficiario}
                        </p>
                        <span className="text-sm font-bold text-foreground flex-shrink-0">
                          {formatCurrency(Number(item.valorConsulta))}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.descricao} — {formatDate(item.dataConsulta)}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-[10px] text-muted-foreground/70">
                          Pagador: {item.nomePagador}
                        </span>
                        {item.arquivoKey ? (
                          <span className="flex items-center gap-1 text-[10px] text-blue-600">
                            <FileText size={10} />
                            PDF anexado
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] text-amber-600">
                            <AlertCircle size={10} />
                            Sem PDF
                          </span>
                        )}
                      </div>
                    </div>

                    <ChevronRight size={16} className="text-muted-foreground flex-shrink-0 mt-1" />
                  </div>
                </div>
              ))}

              {/* Paginação */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 text-xs font-medium rounded-xl bg-muted disabled:opacity-40 hover:bg-muted/80 transition-colors"
                  >
                    Anterior
                  </button>
                  <span className="text-xs text-muted-foreground">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 text-xs font-medium rounded-xl bg-muted disabled:opacity-40 hover:bg-muted/80 transition-colors"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
