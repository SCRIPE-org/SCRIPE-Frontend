import { type SessionStatus } from "@modules/academy/shared";

export const sessionStatusVariants: Record<
  SessionStatus,
  "info" | "warning" | "success" | "destructive"
> = {
  Scheduled: "info",
  InProgress: "warning",
  Completed: "success",
  Cancelled: "destructive",
};
