import { useQuery } from "@tanstack/react-query";
import { listAttendanceTransferOptions } from "@/services/operation/listAttendanceTransferOptions";
import { isForbiddenError } from "@/utils/operationalAttendanceErrors";

export function useOperationalAttendanceTransferOptions(
  workspaceId?: string,
  attendanceId?: string,
  enabled = true,
) {
  const query = useQuery({
    queryKey: [
      "operation",
      "attendance-transfer-options",
      workspaceId,
      attendanceId,
    ],
    queryFn: () => {
      if (!workspaceId) {
        throw new Error("Workspace operacional não selecionado");
      }
      if (!attendanceId) {
        throw new Error("ID do atendimento não informado");
      }

      return listAttendanceTransferOptions({ workspaceId, attendanceId });
    },
    enabled: Boolean(workspaceId && attendanceId && enabled),
    retry: (failureCount, error) => !isForbiddenError(error) && failureCount < 3,
  });

  return {
    ...query,
    isForbidden: query.isError && isForbiddenError(query.error),
  };
}
