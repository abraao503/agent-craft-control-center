import type {
  TemplateHeaderMedia,
  TemplateHeaderMediaFormat,
} from "@/types/operation-attendance";

const MEGABYTE = 1024 * 1024;

export const TEMPLATE_HEADER_MEDIA_RULES: Record<
  TemplateHeaderMediaFormat,
  { label: string; accept: string; hint: string; maxBytes: number }
> = {
  IMAGE: {
    label: "Imagem do template",
    accept: "image/jpeg,image/png",
    hint: "JPG ou PNG de até 5 MB",
    maxBytes: 5 * MEGABYTE,
  },
  DOCUMENT: {
    label: "Documento do template",
    accept: "application/pdf,.pdf",
    hint: "PDF de até 50 MB",
    maxBytes: 50 * MEGABYTE,
  },
};

const SIGNATURES: Record<TemplateHeaderMediaFormat, number[][]> = {
  IMAGE: [
    [0xff, 0xd8, 0xff],
    [0x89, 0x50, 0x4e, 0x47],
  ],
  DOCUMENT: [[0x25, 0x50, 0x44, 0x46, 0x2d]],
};

/** Returns a message for the operator, or null when the file can be sent. */
export async function validateTemplateHeaderFile(
  file: File,
  format: TemplateHeaderMediaFormat,
): Promise<string | null> {
  const rules = TEMPLATE_HEADER_MEDIA_RULES[format];
  if (file.size > rules.maxBytes) {
    return `O arquivo é grande demais. Use ${rules.hint}.`;
  }

  try {
    const start = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const matches = SIGNATURES[format].some((signature) =>
      signature.every((byte, index) => start[index] === byte),
    );
    return matches ? null : `Arquivo inválido. Use ${rules.hint}.`;
  } catch {
    return "Não foi possível ler o arquivo. Selecione-o novamente.";
  }
}

/** Explains why the approved sample is not available as the default file. */
export function getTemplateHeaderMediaNotice(
  media: TemplateHeaderMedia,
): string | null {
  if (media.defaultMedia) {
    return media.error
      ? "Não foi possível conferir se o arquivo mudou na Meta. A última cópia válida será usada."
      : null;
  }

  switch (media.error) {
    case "SAMPLE_INVALID":
      return "O arquivo de exemplo da Meta está em um formato não aceito. Será preciso anexar um arquivo a cada envio.";
    case "SAMPLE_TOO_LARGE":
      return "O arquivo de exemplo da Meta é grande demais. Será preciso anexar um arquivo a cada envio.";
    case "DEFAULT_MEDIA_MISSING":
      return "O arquivo padrão não está mais disponível. Anexe um arquivo ou sincronize os templates novamente.";
    default:
      return "Este template não tem arquivo padrão. Anexe um arquivo para enviar ou sincronize os templates novamente.";
  }
}

export function getSentTemplateHeaderMedia(
  snapshot: unknown,
): { type: "image" | "document"; fileName: string } | null {
  if (typeof snapshot !== "object" || snapshot === null) return null;

  const media = (snapshot as { headerMedia?: unknown }).headerMedia;
  if (typeof media !== "object" || media === null) return null;

  const { type, fileName } = media as { type?: unknown; fileName?: unknown };
  if (type !== "image" && type !== "document") return null;

  return { type, fileName: typeof fileName === "string" ? fileName : "" };
}
