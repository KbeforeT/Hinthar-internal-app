export interface GateArrivalNotificationPayload {
  type: "GATE_ARRIVAL";
  studentId: number;
  studentName: string;
  uniqueCode: string;
  campus: string;
  date: string;
  timestamp: string;
}

export function buildGateArrivalMessage(params: {
  studentName: string;
  campusName?: string | null;
  timeLabel: string;
}): { title: string; body: string } {
  const campus = params.campusName?.trim() || "Shwe Padauk";
  return {
    title: "Student Arrived at Campus",
    body: `${params.studentName} arrived at ${campus} Campus at ${params.timeLabel}.`,
  };
}
