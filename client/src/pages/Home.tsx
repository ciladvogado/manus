import { useState } from "react";
import { Link } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAccessLog } from "@/hooks/useAccessLog";
import { AppLayout } from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  Plus,
  Search,
  ChevronRight,
  Trash2,
  Calendar,
  User,
  CreditCard,
  FileText,
  Paperclip,
} from "lucide-react";
import { formatCurrency, formatDate, formatCpf } from "@/lib/formatters";

export default function Home() {
  useAccessLog();
  const [page] = useState(1);
  const [search, setSearch] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.pagamentos.listar.useQuery({ page, limit: 50 });
  const excluir = trpc.pagamentos.excluir.useMutation({
    onSuccess: () => {
      utils.pagamentos.listar.invalidate();
      toast.success("Pagamento excluído com sucesso");
      setDeleteId(null);
    },
    onError: () => toast.error("Erro ao excluir pagamento"),
  });

  const pagamentos = data?.items ?? [];
  const filtered = search
    ? pagamentos.filter(
        (p) =>
          p.nomePagador.toLowerCase().includes(search.toLowerCase()) ||
          p.cpfPagador.includes(search)
      )
    : pagamentos;

  const dispositivo = navigator.userAgent.substring(0, 200);

  return (
    <AppLayout>
      <div className="container pt-6 pb-4 space-y-5">
        {/* Stats bar */}
        <div className="grid grid-cols-2 gap-3">
          <div className="card-premium p-4">
            <p className="text-xs text-muted-foreground font-medium">Total de Pagamentos</p>
            <p className="text-2xl font-bold text-primary mt-1">{data?.total ?? 0}</p>
          </div>
          <div className="card-premium p-4">
            <p className="text-xs text-muted-foreground font-medium">Nesta Página</p>
            <p className="text-2xl font-bold text-primary mt-1">{filtered.length}</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou CPF..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-11 bg-card border-border"
          />
        </div>

        {/* List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-premium p-4 animate-pulse">
                <div className="h-4 bg-muted rounded w-2/3 mb-2" />
                <div className="h-3 bg-muted rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
              <FileText size={28} className="text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold text-foreground mb-1">
              {search ? "Nenhum resultado" : "Nenhum pagamento"}
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              {search ? "Tente outro termo de busca" : "Comece cadastrando um novo pagamento"}
            </p>
            {!search && (
              <Link href="/pagamento/novo">
                <Button className="gap-2">
                  <Plus size={16} />
                  Novo Pagamento
                </Button>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => (
              <div key={p.id} className="card-premium animate-slide-up">
                <Link href={`/pagamento/${p.id}`}>
                  <div className="p-4 cursor-pointer">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm font-bold text-primary">
                            {p.nomePagador.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm truncate">
                            {p.nomePagador}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                            <CreditCard size={11} />
                            {formatCpf(p.cpfPagador)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold text-primary text-base">
                          {formatCurrency(Number(p.valorTotal))}
                        </p>
                        <ChevronRight size={14} className="text-muted-foreground ml-auto mt-1" />
                      </div>
                    </div>

                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar size={11} />
                        {formatDate(p.dataPagamento)}
                      </span>
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <User size={11} />
                        Incluído {formatDate(p.createdAt)}
                      </span>
                      {(p as any).comprovanteUrl && (
                        <span className="flex items-center gap-1 text-xs text-primary ml-auto">
                          <Paperclip size={11} />
                          Comprovante
                        </span>
                      )}
                    </div>
                  </div>
                </Link>

                {/* Delete button */}
                <div className="px-4 pb-3 flex justify-end">
                  <button
                    onClick={() => setDeleteId(p.id)}
                    className="flex items-center gap-1.5 text-xs text-destructive/70 hover:text-destructive transition-colors py-1 px-2 rounded-lg hover:bg-destructive/5"
                  >
                    <Trash2 size={13} />
                    Excluir
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* FAB */}
      <Link href="/pagamento/novo">
        <button className="fixed bottom-24 right-5 w-14 h-14 rounded-2xl bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform z-40">
          <Plus size={24} />
        </button>
      </Link>

      {/* Delete Dialog */}
      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="mx-4 rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir Pagamento?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação é irreversível. O pagamento e todos os atendimentos vinculados serão excluídos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() =>
                deleteId !== null &&
                excluir.mutate({ id: deleteId, dispositivo })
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
