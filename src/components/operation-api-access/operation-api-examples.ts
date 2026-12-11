export const attendanceExample = {
  items: [
    {
      id: "attendance-id",
      cycleNumber: 2,
      status: "IN_PROGRESS",
      createdAt: "2026-01-15T14:20:00.000Z",
      updatedAt: "2026-01-15T14:32:00.000Z",
      contact: {
        id: "contact-id",
        name: "Contato de exemplo",
        phone: "+5511999990000",
        origin: null,
        tags: [{ id: "tag-id", name: "Prioridade" }],
      },
      firstCustomerMessage: {
        id: "message-id",
        occurredAt: "2026-01-15T14:21:00.000Z",
        senderType: "CUSTOMER",
      },
      firstResponse: {
        id: "response-id",
        occurredAt: "2026-01-15T14:24:00.000Z",
        senderType: "ASSISTANT",
      },
      firstHumanResponse: {
        id: "human-response-id",
        occurredAt: "2026-01-15T14:27:00.000Z",
        senderType: "HUMAN",
      },
      humanResponseTimeSeconds: 360,
      metricsCalculatedAt: "2026-01-15T14:32:00.000Z",
      historyActivatedAt: "2026-01-01T00:00:00.000Z",
      historyCompleteness: "COMPLETE",
      messageHistoryAvailability: {
        customer: "AVAILABLE",
        response: "AVAILABLE",
      },
      stageHistory: [
        {
          eventId: "stage-event-id",
          status: "IN_PROGRESS",
          enteredAt: "2026-01-15T14:20:00.000Z",
          exitedAt: null,
          durationSeconds: 720,
          isOngoing: true,
        },
      ],
      assigneeHistory: [
        {
          assignee: { type: "HUMAN", id: "user-id", name: "Atendente" },
          enteredAt: "2026-01-15T14:22:00.000Z",
          exitedAt: null,
          durationSeconds: 600,
          isOngoing: true,
          sourceEvent: {
            id: "assignment-event-id",
            action: "ASSIGN",
            aggregateVersion: 3,
          },
        },
      ],
    },
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1,
};

export const messageExample = {
  items: [
    {
      id: "message-id",
      conversationId: "conversation-id",
      contact: {
        id: "contact-id",
        name: "Maria Silva",
        phone: "5511999990000",
      },
      currentAssignee: { type: "HUMAN", id: "user-id", name: "João Santos" },
      content: "Olá! Como posso ajudar?",
      type: "text",
      occurredAt: "2026-12-11T13:00:00.000Z",
      recordedAt: "2026-12-11T13:00:01.000Z",
      timestampSource: "PROVIDER",
    },
  ],
  total: 1,
  page: 1,
  limit: 20,
  totalPages: 1,
};

export const changesExample = {
  items: [
    {
      attendanceId: "attendance-id",
      revision: "42",
      changedAt: "2026-12-11T13:00:00.000Z",
      operation: "UPSERT",
      data: attendanceExample.items[0],
    },
  ],
  hasMore: false,
  nextCursor: "<cursor assinado retornado pela API>",
};
