import { useState, useCallback, useRef } from "react";
import { trpc } from "@/lib/trpc";

type Suggestion = { cpf: string; nome: string | null };

export function useAutocompletePagador() {
  const [termo, setTermo] = useState("");
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: sugestoes = [] } = trpc.autocomplete.pagador.useQuery(
    { termo },
    { enabled: termo.length >= 2 }
  );

  const handleChange = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setTermo(value);
      setOpen(value.length >= 2);
    }, 300);
  }, []);

  return { sugestoes: sugestoes as Suggestion[], open, setOpen, handleChange, setTermo };
}

export function useAutocompleteBeneficiario() {
  const [termo, setTermo] = useState("");
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: sugestoes = [] } = trpc.autocomplete.beneficiario.useQuery(
    { termo },
    { enabled: termo.length >= 2 }
  );

  const handleChange = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setTermo(value);
      setOpen(value.length >= 2);
    }, 300);
  }, []);

  return { sugestoes: sugestoes as Suggestion[], open, setOpen, handleChange, setTermo };
}
