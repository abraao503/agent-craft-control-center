import { useRef, useState } from "react";
import { Paperclip, RotateCcw } from "lucide-react";
import type { TemplateHeaderMedia } from "@/types/operation-attendance";
import { Button } from "@/components/ui/button";
import {
  getTemplateHeaderMediaNotice,
  TEMPLATE_HEADER_MEDIA_RULES,
  validateTemplateHeaderFile,
} from "@/utils/templateHeaderMedia";

type TemplateHeaderMediaFieldProps = {
  media: TemplateHeaderMedia;
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
};

export function TemplateHeaderMediaField({
  media,
  file,
  onChange,
  disabled,
}: TemplateHeaderMediaFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const rules = TEMPLATE_HEADER_MEDIA_RULES[media.format];
  const notice = file ? null : getTemplateHeaderMediaNotice(media);

  const handleSelect = async (selected: File | undefined) => {
    if (!selected) return;

    const problem = await validateTemplateHeaderFile(selected, media.format);
    setError(problem);
    if (!problem) onChange(selected);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{rules.label}</p>
      <p className="truncate text-sm text-muted-foreground" title={file?.name}>
        {file
          ? file.name
          : media.defaultMedia
            ? "Arquivo padrão do template"
            : "Nenhum arquivo selecionado"}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept={rules.accept}
          aria-label={rules.label}
          disabled={disabled}
          onChange={(event) => {
            void handleSelect(event.target.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
        >
          <Paperclip className="mr-2 h-4 w-4" />
          {file || media.defaultMedia ? "Trocar arquivo" : "Anexar arquivo"}
        </Button>
        {file ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={() => {
              setError(null);
              onChange(null);
            }}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            {media.defaultMedia ? "Voltar ao padrão" : "Remover arquivo"}
          </Button>
        ) : null}
        <span className="text-xs text-muted-foreground">{rules.hint}</span>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? <p className="text-xs text-amber-700">{notice}</p> : null}
    </div>
  );
}
