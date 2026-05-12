import { useState, useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { trpc } from "@/lib/trpc";
import { formatCurrency, formatDate, formatCpf } from "@/lib/formatters";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Filter,
  X,
  User,
  TrendingUp,
  FileText,
  Check,
} from "lucide-react";
import { Link } from "wouter";

// ─── Helpers de data ──────────────────────────────────────────────────────────
function startOfMonth(year: number, month: number): Date {
  return new Date(year, month, 1, 0, 0, 0, 0);
}
function endOfMonth(year: number, month: number): Date {
  return new Date(year, month + 1, 0, 23, 59, 59, 999);
}
function toInputDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
function fromInputDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}
const MESES = [
  "Janeiro","Fevereiro","Março","Abril","Maio","Junho",
  "Julho","Agosto","Setembro","Outubro","Novembro","Dezembro",
];

type ModoFiltro = "mensal" | "periodo";

export default function Relatorio() {
  const hoje = new Date();

  // ── Navegação mensal ──────────────────────────────────────────────────────
  const [ano, setAno] = useState(hoje.getFullYear());
  const [mes, setMes] = useState(hoje.getMonth());

  // ── Filtro por período ────────────────────────────────────────────────────
  const [modoFiltro, setModoFiltro] = useState<ModoFiltro>("mensal");
  const [periodoInicio, setPeriodoInicio] = useState(toInputDate(startOfMonth(hoje.getFullYear(), hoje.getMonth())));
  const [periodoFim, setPeriodoFim] = useState(toInputDate(endOfMonth(hoje.getFullYear(), hoje.getMonth())));

  // ── Filtro por pagador ────────────────────────────────────────────────────
  const [cpfPagadorFiltro, setCpfPagadorFiltro] = useState<string | null>(null);
  const [nomePagadorFiltro, setNomePagadorFiltro] = useState<string | null>(null);
  const [showPagadorPanel, setShowPagadorPanel] = useState(false);

  // Validacao de periodo ───────────────────────────────────────────────────
  const periodoInvalido = useMemo(() => {
    if (modoFiltro !== "periodo") return false;
    return fromInputDate(periodoInicio) > fromInputDate(periodoFim);
  }, [modoFiltro, periodoInicio, periodoFim]);

  // ── Datas efetivas para a query ───────────────────────────────────────────────────
  const { dataInicio, dataFim } = useMemo(() => {
    if (modoFiltro === "mensal") {
      return { dataInicio: startOfMonth(ano, mes), dataFim: endOfMonth(ano, mes) };
    }
    // Se período inválido, inverte para evitar query com datas trocadas
    const di = fromInputDate(periodoInicio);
    const df = fromInputDate(periodoFim);
    return di <= df ? { dataInicio: di, dataFim: df } : { dataInicio: df, dataFim: di };
  }, [modoFiltro, ano, mes, periodoInicio, periodoFim]);
  const { data, isLoading } = trpc.relatorio.buscar.useQuery({
    dataInicio,
    dataFim,
    cpfPagador: cpfPagadorFiltro,
  });

  const { data: pagadores } = trpc.relatorio.listaPagadores.useQuery();

  // ── Navegação mensal ──────────────────────────────────────────────────────
  function mesAnterior() {
    if (mes === 0) { setMes(11); setAno(a => a - 1); }
    else setMes(m => m - 1);
  }
  function mesProximo() {
    if (mes === 11) { setMes(0); setAno(a => a + 1); }
    else setMes(m => m + 1);
  }

  const items = data?.items ?? [];
  const totalValor = data?.totalValor ?? 0;
  const count = data?.count ?? 0;

  return (
    <AppLayout>
      <div className="container pt-6 pb-6 space-y-4">
        {/* Header */}
        <div>
          <h1 className="text-xl font-bold text-foreground">Relatório</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Resumo de pagamentos por período</p>
        </div>

        {/* Tabs: Mensal / Período */}
        <div className="flex gap-1 p-1 bg-muted rounded-xl">
          <button
            onClick={() => setModoFiltro("mensal")}
            className={`flex-1 h-8 rounded-lg text-sm font-medium transition-all ${
              modoFiltro === "mensal"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Mensal
          </button>
          <button
            onClick={() => setModoFiltro("periodo")}
            className={`flex-1 h-8 rounded-lg text-sm font-medium transition-all ${
              modoFiltro === "periodo"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Por Período
          </button>
        </div>

        {/* Navegação mensal */}
        {modoFiltro === "mensal" && (
          <div className="card-premium p-4">
            <div className="flex items-center justify-between">
              <button
                onClick={mesAnterior}
                className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="text-center">
                <p className="text-base font-bold text-foreground">{MESES[mes]}</p>
                <p className="text-xs text-muted-foreground">{ano}</p>
              </div>
              <button
                onClick={mesProximo}
                className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Filtro por período */}
        {modoFiltro === "periodo" && (
          <div className="card-premium p-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Calendar size={12} />
              Período
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data inicial</label>
                <input
                  type="date"
                  value={periodoInicio}
                  onChange={e => setPeriodoInicio(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground">Data final</label>
                <input
                  type="date"
                  value={periodoFim}
                  onChange={e => setPeriodoFim(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>
            </div>
          </div>
        )}

        {/* Filtro por Pagador */}
        <div className="space-y-2">
          <button
            onClick={() => setShowPagadorPanel(v => !v)}
            className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all ${
              cpfPagadorFiltro
                ? "bg-primary/5 border-primary/30 text-primary"
                : "bg-card border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              <User size={15} />
              {cpfPagadorFiltro ? (
                <span className="text-primary">{nomePagadorFiltro} — {formatCpf(cpfPagadorFiltro)}</span>
              ) : (
                "Filtrar por Pagador"
              )}
            </span>
            <span className="flex items-center gap-1.5">
              {cpfPagadorFiltro && (
                <span
                  onClick={e => { e.stopPropagation(); setCpfPagadorFiltro(null); setNomePagadorFiltro(null); }}
                  className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  <X size={11} />
                </span>
              )}
              <Filter size={14} />
            </span>
          </button>

          {/* Painel de seleção de pagador */}
          {showPagadorPanel && (
            <div className="card-premium overflow-hidden">
              <div className="p-3 border-b border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Selecione um Pagador
                </p>
              </div>
              <div className="max-h-56 overflow-y-auto">
                {/* Opção "Todos" */}
                <button
                  onClick={() => { setCpfPagadorFiltro(null); setNomePagadorFiltro(null); setShowPagadorPanel(false); }}
                  className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border/50 ${
                    !cpfPagadorFiltro ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <User size={14} className="text-muted-foreground" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-foreground">Todos os Pagadores</p>
                  </div>
                  {!cpfPagadorFiltro && <Check size={14} className="text-primary flex-shrink-0" />}
                </button>

                {pagadores?.length === 0 && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    Nenhum pagador cadastrado
                  </div>
                )}

                {pagadores?.map(p => (
                  <button
                    key={p.cpf}
                    onClick={() => {
                      setCpfPagadorFiltro(p.cpf);
                      setNomePagadorFiltro(p.nome);
                      setShowPagadorPanel(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors ${
                      cpfPagadorFiltro === p.cpf ? "bg-primary/5" : ""
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-primary">
                        {p.nome?.charAt(0).toUpperCase() ?? "?"}
                      </span>
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.nome}</p>
                      <p className="text-xs text-muted-foreground">{formatCpf(p.cpf)}</p>
                    </div>
                    {cpfPagadorFiltro === p.cpf && <Check size={14} className="text-primary flex-shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Cards de resumo */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card-premium p-4">
            <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
              <FileText size={11} />
              Pagamentos
            </p>
            <p className="text-2xl font-bold text-primary mt-1">{count}</p>
          </div>
          <div className="card-premium p-4">
            <p className="text-xs text-muted-foreground font-medium flex items-center gap-1.5">
              <TrendingUp size={11} />
              Total
            </p>
            <p className="text-lg font-bold text-primary mt-1">{formatCurrency(totalValor)}</p>
          </div>
        </div>

        {/* Lista de pagamentos */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="card-premium p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-2/3 mb-2" />
                <div className="h-3 bg-muted rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <FileText size={24} className="text-muted-foreground" />
            </div>
            <p className="text-sm font-semibold text-foreground">Nenhum pagamento encontrado</p>
            <p className="text-xs text-muted-foreground mt-1">
              Tente ajustar os filtros de período ou pagador
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-1">
              Pagamentos no período
            </p>
            {items.map(p => (
              <Link key={p.id} href={`/pagamento/${p.id}`}>
                <div className="card-premium p-4 cursor-pointer hover:border-primary/30 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-xs font-bold text-primary">
                          {p.nomePagador.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground text-sm truncate">{p.nomePagador}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{formatCpf(p.cpfPagador)}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-bold text-primary text-sm">{formatCurrency(Number(p.valorTotal))}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatDate(p.dataPagamento)}</p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
