import { useEffect, useState } from "react";
import { FileText } from "lucide-react";
import type { TemplateHeaderMediaFormat } from "@/types/operation-attendance";
import { cn } from "@/lib/utils";

type TemplateHeaderMediaPreviewProps = {
  format: TemplateHeaderMediaFormat;
  url?: string | null;
  fileName?: string | null;
  className?: string;
};

export function TemplateHeaderMediaPreview({
  format,
  url,
  fileName,
  className,
}: TemplateHeaderMediaPreviewProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => setHasError(false), [url]);

  if (format === "IMAGE" && url && !hasError) {
    return (
      <img
        src={url}
        alt="Imagem do template"
        className={cn("max-h-40 max-w-full rounded-md object-contain", className)}
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-md border border-dashed bg-muted/30 px-3 py-2 text-xs text-muted-foreground",
        className,
      )}
    >
      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="truncate" title={fileName ?? undefined}>
        {hasError
          ? "Não foi possível exibir a imagem."
          : url
            ? fileName || "Documento"
            : "Nenhum arquivo selecionado"}
      </span>
    </div>
  );
}
