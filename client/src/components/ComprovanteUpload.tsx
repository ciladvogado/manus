import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Upload, X, FileText, Image, Eye, Paperclip } from "lucide-react";

interface ComprovanteUploadProps {
  pagamentoId: number;
  comprovanteUrl?: string | null;
  comprovanteNome?: string | null;
  onSuccess?: (url: string) => void;
}

const TIPOS_ACEITOS = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
const EXTENSOES = ".pdf,.jpg,.jpeg,.png";

function isImagem(nome: string | null | undefined): boolean {
  if (!nome) return false;
  return /\.(jpg|jpeg|png)$/i.test(nome);
}

export function ComprovanteUpload({
  pagamentoId,
  comprovanteUrl,
  comprovanteNome,
  onSuccess,
}: ComprovanteUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const utils = trpc.useUtils();

  const uploadMutation = trpc.pagamentos.uploadComprovante.useMutation({
    onSuccess: (data) => {
      utils.pagamentos.buscar.invalidate({ id: pagamentoId });
      utils.pagamentos.listar.invalidate();
      toast.success("Comprovante anexado com sucesso!");
      setFile(null);
      onSuccess?.(data.url);
    },
    onError: () => toast.error("Erro ao enviar comprovante"),
  });

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      const base64 = btoa(binary);
      const MIME_VALIDOS = ["application/pdf", "image/jpeg", "image/jpg", "image/png"] as const;
      type MimeValido = typeof MIME_VALIDOS[number];
      const mimeType: MimeValido = MIME_VALIDOS.includes(file.type as MimeValido)
        ? (file.type as MimeValido)
        : "application/pdf";
      await uploadMutation.mutateAsync({
        pagamentoId,
        fileName: file.name,
        fileBase64: base64,
        mimeType,
        dispositivo: navigator.userAgent.substring(0, 200),
      });
    } finally {
      setUploading(false);
    }
  }

  // Se já tem comprovante e não está selecionando novo arquivo
  if (comprovanteUrl && !file) {
    return (
      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Comprovante de Pagamento
        </p>
        <div className="flex items-center gap-3 p-3 bg-muted/60 rounded-xl border border-border">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
            {isImagem(comprovanteNome) ? (
              <Image size={16} className="text-primary" />
            ) : (
              <FileText size={16} className="text-primary" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-foreground">
              {comprovanteNome ?? "comprovante"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isImagem(comprovanteNome) ? "Imagem" : "PDF"}
            </p>
          </div>
          <a
            href={comprovanteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 transition-colors py-1.5 px-3 rounded-lg bg-primary/10 hover:bg-primary/15"
          >
            <Eye size={13} />
            Ver
          </a>
        </div>
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer w-fit">
          <Paperclip size={12} />
          Substituir comprovante
          <input
            type="file"
            accept={EXTENSOES}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!TIPOS_ACEITOS.includes(f.type)) {
                toast.error("Formato não suportado. Use PDF, JPG ou PNG.");
                return;
              }
              if (f.size > 16 * 1024 * 1024) {
                toast.error("Arquivo muito grande. Máximo 16MB.");
                return;
              }
              setFile(f);
            }}
          />
        </label>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        Comprovante de Pagamento
      </p>

      {file ? (
        <div className="space-y-3">
          <div className="flex items-center gap-3 p-3 bg-muted rounded-xl">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              {isImagem(file.name) ? (
                <Image size={16} className="text-primary" />
              ) : (
                <FileText size={16} className="text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB</p>
            </div>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="w-7 h-7 rounded-lg bg-muted-foreground/10 flex items-center justify-center hover:bg-destructive/10 hover:text-destructive transition-colors"
            >
              <X size={14} />
            </button>
          </div>
          <button
            type="button"
            onClick={handleUpload}
            disabled={uploading}
            className="w-full h-10 rounded-xl bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center gap-2 hover:bg-primary/90 disabled:opacity-60 transition-colors"
          >
            {uploading ? (
              <>
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Upload size={15} />
                Enviar Comprovante
              </>
            )}
          </button>
        </div>
      ) : (
        <label className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all">
          <Upload size={20} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground text-center">
            Toque para anexar o comprovante
          </p>
          <p className="text-xs text-muted-foreground/60">PDF, JPG ou PNG — máx. 16MB — opcional</p>
          <input
            type="file"
            accept={EXTENSOES}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              if (!TIPOS_ACEITOS.includes(f.type)) {
                toast.error("Formato não suportado. Use PDF, JPG ou PNG.");
                return;
              }
              if (f.size > 16 * 1024 * 1024) {
                toast.error("Arquivo muito grande. Máximo 16MB.");
                return;
              }
              setFile(f);
            }}
          />
        </label>
      )}
    </div>
  );
}
