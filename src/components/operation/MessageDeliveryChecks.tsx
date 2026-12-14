import { AlertCircle, Check, CheckCheck, Clock, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import type {
  MessageDeliveryCheckSummary,
  MessageDeliveryChecksQueryState,
} from "@/types/operation-attendance";

function formatDeliveryCheckTime(observedAt?: string | null): string | null {
  if (!observedAt) return null;

  const date = new Date(observedAt);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Meta downloads the file after accepting the message, so these arrive later.
const META_MEDIA_ERROR_CODES = new Set(["131052", "131053"]);

function buildFailureDetails(
  errorCode?: string | null,
  errorMessage?: string | null,
): string[] {
  return [
    errorCode && META_MEDIA_ERROR_CODES.has(errorCode.trim())
      ? "O WhatsApp não conseguiu baixar ou aceitar o arquivo. Confira o arquivo e envie novamente."
      : null,
    errorCode?.trim() ? `Código: ${errorCode.trim()}` : null,
    errorMessage?.trim() || null,
  ].filter((detail): detail is string => Boolean(detail));
}

function DeliveryStatusIcon({
  status,
  observedAt,
  errorCode,
  errorMessage,
}: {
  status: string;
  observedAt?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
}) {
  const normalizedStatus = status.trim().toUpperCase();
  const observedTime = formatDeliveryCheckTime(observedAt);
  const isRead = ["READ", "READ_BY_ME", "PLAYED"].includes(normalizedStatus);
  const isDelivered = ["DELIVERED", "DELIVERY_ACK", "RECEIVED"].includes(
    normalizedStatus,
  );
  const isPending = [
    "ACCEPTED",
    "PENDING",
    "PROCESSING",
    "QUEUED",
    "UNKNOWN",
  ].includes(normalizedStatus);
  const isFailure = ["FAILED", "ERROR"].includes(normalizedStatus);
  const label = isRead
    ? "Mensagem lida"
    : isDelivered
      ? "Mensagem entregue"
      : isFailure
        ? "Falha no envio"
        : isPending
          ? "Mensagem pendente"
          : "Mensagem enviada";
  const failureDetails = isFailure
    ? buildFailureDetails(errorCode, errorMessage)
    : [];
  const headline = observedTime ? `${label} · ${observedTime}` : label;
  const title = [headline, ...failureDetails].join("\n");
  const iconClassName = "h-4 w-4 shrink-0";
  const renderIcon = (icon: ReactNode, isFailure = false) => (
    <span
      className={isFailure ? "inline-flex cursor-help" : "inline-flex"}
      role="img"
      aria-label={isFailure ? title : label}
      title={title}
    >
      {icon}
    </span>
  );

  if (isPending) {
    return renderIcon(
      <Clock
        className={`${iconClassName} text-slate-300`}
        aria-hidden="true"
      />
    );
  }

  if (isFailure) {
    return renderIcon(
      <AlertCircle
        className={`${iconClassName} text-red-300`}
        aria-hidden="true"
      />,
      true,
    );
  }

  if (isRead || isDelivered) {
    return renderIcon(
      <CheckCheck
        className={`${iconClassName} ${
          isRead ? "text-blue-300" : "text-slate-300"
        }`}
        aria-hidden="true"
      />
    );
  }

  return renderIcon(
    <Check
      className={`${iconClassName} text-slate-300`}
      aria-hidden="true"
    />
  );
}

export function MessageDeliveryChecks({
  summary,
  state = "ready",
  errorCode,
  errorMessage,
}: {
  summary?: MessageDeliveryCheckSummary;
  state?: Exclude<MessageDeliveryChecksQueryState, "disabled">;
  errorCode?: string | null;
  errorMessage?: string | null;
}) {
  if (summary?.statusTrackingSupported) {
    const latestCheck = summary.checks[summary.checks.length - 1];
    const status = summary.deliveryStatus || latestCheck?.status;

    if (status) {
      const observedAt = summary.deliveryUpdatedAt || latestCheck?.observedAt;

      return (
        <span className="inline-flex items-center" aria-label="Status da mensagem">
          <DeliveryStatusIcon
            status={status}
            observedAt={observedAt}
            errorCode={errorCode}
            errorMessage={errorMessage}
          />
        </span>
      );
    }
  }

  if (state === "loading") {
    return (
      <span
        className="inline-flex"
        role="status"
        aria-label="Carregando confirmações de entrega"
        title="Carregando confirmações de entrega"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      </span>
    );
  }

  if (state === "error") {
    return (
      <span className="text-xs text-destructive" role="alert">
        Não foi possível carregar as confirmações de entrega.
      </span>
    );
  }

  return null;
}
