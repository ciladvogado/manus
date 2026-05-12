import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import PagamentoForm from "./pages/PagamentoForm";
import PagamentoDetalhe from "./pages/PagamentoDetalhe";
import AtendimentoForm from "./pages/AtendimentoForm";
import Logs from "./pages/Logs";
import Relatorio from "./pages/Relatorio";
import Dashboard from "./pages/Dashboard";

function Router() {
  return (
    <Switch>
      {/* Listagem de pagamentos */}
      <Route path="/" component={Home} />

      {/* Novo pagamento */}
      <Route path="/pagamento/novo" component={PagamentoForm} />

      {/* Editar pagamento */}
      <Route path="/pagamento/:id/editar">
        {(params) => <PagamentoForm />}
      </Route>

      {/* Detalhe do pagamento */}
      <Route path="/pagamento/:id" component={PagamentoDetalhe} />

      {/* Novo atendimento */}
      <Route path="/pagamento/:pagamentoId/atendimento/novo">
        {(params) => <AtendimentoForm />}
      </Route>

      {/* Editar atendimento */}
      <Route path="/pagamento/:pagamentoId/atendimento/:atendimentoId/editar">
        {(params) => <AtendimentoForm />}
      </Route>

      {/* Upload PDF (redireciona para editar) */}
      <Route path="/pagamento/:pagamentoId/atendimento/:atendimentoId/upload">
        {(params) => <AtendimentoForm />}
      </Route>

      {/* Relatório */}
      <Route path="/relatorio" component={Relatorio} />
      <Route path="/dashboard" component={Dashboard} />

      {/* Logs */}
      <Route path="/logs" component={Logs} />

      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster position="top-center" richColors />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
