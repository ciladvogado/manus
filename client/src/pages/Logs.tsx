import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { AppLayout } from "@/components/AppLayout";
import { formatDateTime } from "@/lib/formatters";
import {
  Shield,
  LogIn,
  Plus,
  Edit2,
  Trash2,
  Paperclip,
  ChevronLeft,
  ChevronRight,
  Activity,
  Monitor,
} from "lucide-react";
import { cn } from "@/lib/utils";

type LogTipo = "auditoria" | "acesso" | undefined;

const ACOES_ICONS: Record<string, React.ReactNode> = {
  "Criou Pagamento": <Plus size={14} className="text-green-600" />,
  "Criou Atendimento": <Plus size={14} className="text-green-600" />,
  "Alterou Pagamento": <Edit2 size={14} className="text-amber-600" />,
  "Alterou Atendimento": <Edit2 size={14} className="text-amber-600" />,
  "Excluiu Pagamento": <Trash2 size={14} className="text-red-600" />,
  "Excluiu Atendimento": <Trash2 size={14} className="text-red-600" />,
  "Anexou PDF": <Paperclip size={14} className="text-blue-600" />,
  "Acesso ao Sistema": <LogIn size={14} className="text-primary" />,
};

const ACOES_CORES: Record<string, string> = {
  "Criou Pagamento": "bg-green-50 border-green-200",
  "Criou Atendimento": "bg-green-50 border-green-200",
  "Alterou Pagamento": "bg-amber-50 border-amber-200",
  "Alterou Atendimento": "bg-amber-50 border-amber-200",
  "Excluiu Pagamento": "bg-red-50 border-red-200",
  "Excluiu Atendimento": "bg-red-50 border-red-200",
  "Anexou PDF": "bg-blue-50 border-blue-200",
  "Acesso ao Sistema": "bg-primary/5 border-primary/20",
};

export default function Logs() {
  const [tipo, setTipo] = useState<LogTipo>(undefined);
  const [page, setPage] = useState(1);
  const LIMIT = 20;

  const { data, isLoading } = trpc.logs.listar.useQuery({ tipo, page, limit: LIMIT });

  const logs = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const tabs: { label: string; value: LogTipo; icon: React.ReactNode }[] = [
    { label: "Todos", value: undefined, icon: <Activity size={14} /> },
    { label: "Auditoria", value: "auditoria", icon: <Shield size={14} /> },
    { label: "Acesso", value: "acesso", icon: <Monitor size={14} /> },
  ];

  return (
    <AppLayout>
      <div className="container pt-5 pb-6 space-y-5">
        {/* Header */}
        <div>
          <h2 className="text-xl font-semibold text-foreground">Trilha de Auditoria</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Registro de todas as ações e acessos ao sistema
          </p>
        </div>

        {/* Stats */}
        <div className="card-premium p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Total de Registros</p>
            <p className="text-2xl font-bold text-primary">{total}</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Shield size={22} className="text-primary" />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-muted p-1 rounded-xl">
          {tabs.map((tab) => (
            <button
              key={String(tab.value)}
              onClick={() => { setTipo(tab.value); setPage(1); }}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-all",
                tipo === tab.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mb-3">
              <Shield size={24} className="text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">Nenhum registro</p>
            <p className="text-xs text-muted-foreground mt-1">
              Os logs aparecerão aqui conforme o sistema for utilizado
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {logs.map((log) => (
              <div
                key={log.id}
                className={cn(
                  "rounded-xl border p-3.5 animate-slide-up",
                  ACOES_CORES[log.acao] ?? "bg-card border-border"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-lg bg-white/70 flex items-center justify-center flex-shrink-0 mt-0.5">
                    {ACOES_ICONS[log.acao] ?? <Activity size={14} className="text-muted-foreground" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">{log.acao}</p>
                      <span className="text-[10px] text-muted-foreground flex-shrink-0">
                        #{log.idRegistro ?? "—"}
                      </span>
                    </div>
                    {log.detalhes && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{log.detalhes}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-[10px] text-muted-foreground">
                        {formatDateTime(log.dataHora)}
                      </span>
                      {log.ip && (
                        <span className="text-[10px] text-muted-foreground">
                          IP: {log.ip}
                        </span>
                      )}
                    </div>
                    {log.dispositivo && (
                      <p className="text-[10px] text-muted-foreground/60 mt-0.5 truncate">
                        {log.dispositivo.split(" | ")[0]?.substring(0, 60)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-1.5 text-xs text-muted-foreground disabled:opacity-40 hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-muted"
            >
              <ChevronLeft size={14} />
              Anterior
            </button>
            <span className="text-xs text-muted-foreground">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="flex items-center gap-1.5 text-xs text-muted-foreground disabled:opacity-40 hover:text-foreground transition-colors py-2 px-3 rounded-lg hover:bg-muted"
            >
              Próxima
              <ChevronRight size={14} />
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
