import {
  attendanceExample,
  changesExample,
  messageExample,
} from "./operation-api-examples";

export interface ApiParameter {
  name: string;
  type: string;
  description: string;
}

export interface ApiEndpoint {
  id: string;
  path: string;
  title: string;
  description: string;
  query: string;
  parameters: ApiParameter[];
  response: object;
  notes: string[];
}

const page: ApiParameter = {
  name: "page",
  type: "integer",
  description: "Página a partir de 1. Padrão: 1.",
};
const limit = (max: number, value: number): ApiParameter => ({
  name: "limit",
  type: "integer",
  description: `De 1 a ${max}. Padrão: ${value}.`,
});
const uuid = (name: string, description: string): ApiParameter => ({
  name,
  type: "UUID",
  description,
});
const phone: ApiParameter = {
  name: "phone",
  type: "string",
  description: "Telefone do contato, com DDI. Aceita formatação.",
};

export const operationApiEndpoints: ApiEndpoint[] = [
  {
    id: "attendances",
    path: "/attendances",
    title: "Consultar atendimentos",
    description:
      "Lista paginada dos ciclos de atendimento do workspace, com contato, responsável e métricas.",
    query: "?status=IN_PROGRESS&limit=20",
    parameters: [
      page,
      limit(200, 20),
      uuid("attendanceId", "Filtra por atendimento."),
      uuid("customerId", "Filtra por contato."),
      phone,
      {
        name: "status",
        type: "enum",
        description:
          "TRIAGE, WAITING_QUEUE, IN_PROGRESS, PENDING, CLOSED ou WAITING_CUSTOMER_REPLY.",
      },
      uuid("assigneeUserId", "Responsável humano atual."),
      uuid("assigneeAssistantId", "Assistente responsável atual."),
      {
        name: "createdFrom / createdTo",
        type: "date-time",
        description: "Período de criação: início inclusivo, fim exclusivo.",
      },
      {
        name: "updatedFrom / updatedTo",
        type: "date-time",
        description:
          "Período de alteração da exportação: início inclusivo, fim exclusivo.",
      },
    ],
    response: attendanceExample,
    notes: [
      "Um item representa um ciclo. As datas são ISO 8601 em UTC; filtros de data aceitam fuso e exigem início anterior ao fim.",
      "firstResponse é a primeira resposta aceita (HUMAN, ASSISTANT ou INTEGRATION). firstHumanResponse é a primeira resposta humana aceita após a primeira mensagem explícita do cliente.",
      "humanResponseTimeSeconds é a diferença inteira em segundos entre a primeira mensagem do cliente e a primeira resposta humana. Retorna null quando falta evidência; intervalos abaixo de um segundo podem retornar 0.",
      "stageHistory e assigneeHistory preservam reentradas e transferências. exitedAt: null e isOngoing: true indicam um período atual, calculado até metricsCalculatedAt; após CLOSED, a duração fica congelada.",
      "historyActivatedAt define o início do histórico. historyCompleteness indica COMPLETE, PARTIAL ou UNAVAILABLE. O histórico anterior ao marco não é reconstruído; quando não há vínculo explícito, os campos de mensagem ficam nulos e messageHistoryAvailability informa o motivo.",
    ],
  },
  {
    id: "changes",
    path: "/attendances/changes",
    title: "Sincronizar alterações",
    description:
      "Sincronização incremental para manter uma cópia externa dos atendimentos.",
    query: "?limit=100",
    parameters: [
      limit(200, 100),
      {
        name: "cursor",
        type: "string",
        description:
          "Opcional na primeira chamada. Nas próximas, envie nextCursor sem modificações (até 2048 caracteres).",
      },
    ],
    response: changesExample,
    notes: [
      "Comece sem cursor. Enquanto hasMore for true, continue com nextCursor. Guarde o último cursor também quando hasMore for false e reutilize-o na próxima consulta.",
      "O cursor é assinado e limitado ao workspace. Alterações recebidas durante a paginação aparecem na próxima rodada.",
      "Cada evento é um UPSERT (data contém o atendimento) ou DELETE (data é null). Use attendanceId como identidade e trate entregas repetidas de forma idempotente.",
      "Exclusões e contatos movidos para fora do workspace geram DELETE. Tags, responsável, atribuição e nomes também geram revisões.",
      "O conteúdo de data segue o mesmo contrato de /attendances, com métricas, períodos e completude do histórico.",
    ],
  },
  {
    id: "messages",
    path: "/messages",
    title: "Consultar mensagens",
    description:
      "Histórico das conversas do workspace, com contato, atendente atual, conteúdo e data/hora.",
    query:
      "?occurredFrom=2026-12-01T00:00:00Z&occurredTo=2026-12-02T00:00:00Z&limit=100",
    parameters: [
      page,
      limit(100, 20),
      uuid("customerId", "Filtra por contato."),
      uuid("conversationId", "Filtra por conversa."),
      phone,
      uuid(
        "sentByUserId",
        "Filtra pelo usuário que enviou a mensagem, não pelo responsável atual.",
      ),
      uuid(
        "sentByAssistantId",
        "Filtra pelo assistente que enviou a mensagem, não pelo responsável atual.",
      ),
      {
        name: "occurredFrom",
        type: "date-time",
        description:
          "Início inclusivo do período da mensagem. ISO 8601 com fuso.",
      },
      {
        name: "occurredTo",
        type: "date-time",
        description: "Fim exclusivo, posterior ao início. ISO 8601 com fuso.",
      },
    ],
    response: messageExample,
    notes: [
      "currentAssignee é o responsável pelo atendimento aberto no momento da consulta: HUMAN ou ASSISTANT, com id e nome. Retorna null se não há atendimento aberto ou responsável atribuído.",
      "O responsável é o atual inclusive nas mensagens antigas. O valor acompanha as transferências do atendimento.",
      "occurredAt usa o horário do provedor (timestampSource: PROVIDER) ou, na ausência, o registro local (RECORDED_AT). recordedAt é sempre o registro local.",
      "A ordenação é por registro local e id, do mais antigo ao mais recente. Uma conversa pode incluir vários ciclos; esta rota não faz sincronização incremental.",
      "Inclui mensagens registradas, inclusive tentativas de envio. Para mídia, content pode ser apenas legenda ou descrição; anexos não são baixados por esta rota.",
    ],
  },
];

export const operationApiErrors = [
  ["400", "Parâmetros, datas ou cursor inválidos."],
  ["401", "Chave ausente, inválida, revogada ou de outro workspace."],
  ["403", "Workspace sem acesso operacional."],
  ["429", "Cota excedida. Aguarde os segundos indicados em Retry-After."],
  ["500", "Falha interna ao consultar os dados."],
  ["503", "Autenticação ou controle de cota indisponível."],
];
