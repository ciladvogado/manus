import { useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Suggestion = { cpf: string; nome: string | null };

interface AutocompleteFieldProps {
  label: string;
  cpfValue: string;
  nomeValue: string;
  onCpfChange: (value: string) => void;
  onNomeChange: (value: string) => void;
  sugestoes: Suggestion[];
  openCpf: boolean;
  openNome: boolean;
  setOpenCpf: (v: boolean) => void;
  setOpenNome: (v: boolean) => void;
  onCpfInput: (value: string) => void;
  onNomeInput: (value: string) => void;
  onSelect: (s: Suggestion) => void;
  cpfPlaceholder?: string;
  nomePlaceholder?: string;
}

export function AutocompleteField({
  label,
  cpfValue,
  nomeValue,
  onCpfChange,
  onNomeChange,
  sugestoes,
  openCpf,
  openNome,
  setOpenCpf,
  setOpenNome,
  onCpfInput,
  onNomeInput,
  onSelect,
  cpfPlaceholder = "000.000.000-00",
  nomePlaceholder = "Nome completo",
}: AutocompleteFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const showSuggestions = (openCpf || openNome) && sugestoes.length > 0;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenCpf(false);
        setOpenNome(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [setOpenCpf, setOpenNome]);

  return (
    <div ref={containerRef} className="space-y-3 relative">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">CPF</Label>
          <Input
            value={cpfValue}
            onChange={(e) => {
              onCpfChange(e.target.value);
              onCpfInput(e.target.value);
            }}
            onFocus={() => cpfValue.length >= 2 && setOpenCpf(true)}
            placeholder={cpfPlaceholder}
            className="h-11 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Nome</Label>
          <Input
            value={nomeValue}
            onChange={(e) => {
              onNomeChange(e.target.value);
              onNomeInput(e.target.value);
            }}
            onFocus={() => nomeValue.length >= 2 && setOpenNome(true)}
            placeholder={nomePlaceholder}
            className="h-11 text-sm"
          />
        </div>
      </div>

      {showSuggestions && (
        <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-popover border border-border rounded-xl shadow-lg overflow-hidden animate-slide-up">
          <p className="px-3 py-2 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider border-b border-border">
            Sugestões
          </p>
          {sugestoes.map((s) => (
            <button
              key={s.cpf}
              type="button"
              className="w-full px-3 py-2.5 text-left hover:bg-muted transition-colors flex items-center gap-3"
              onMouseDown={() => {
                onSelect(s);
                setOpenCpf(false);
                setOpenNome(false);
              }}
            >
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-primary">
                  {(s.nome ?? "?").charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">{s.nome ?? "—"}</p>
                <p className="text-xs text-muted-foreground">{s.cpf}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
