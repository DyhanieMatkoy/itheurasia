import { validateProjectSubmission } from "./validation";
import type { Project } from "./types";
export type ProjectFields = Pick<Project, "name" | "industry" | "country" | "stage" | "pitchDeckUrl" | "targetAmount" | "minTicket" | "equityOffered" | "roundCloseDate"> & {shortDesc:string;longDesc:string};
export function projectValidation(fields: ProjectFields) {
  if (!validateProjectSubmission(fields).ok) return "invalidText";
  if (!Number.isFinite(fields.targetAmount) || fields.targetAmount <= 0 || !Number.isFinite(fields.minTicket) || fields.minTicket <= 0 || fields.minTicket > fields.targetAmount) return "invalidAmounts";
  if (!Number.isFinite(fields.equityOffered) || fields.equityOffered <= 0 || fields.equityOffered > 100) return "invalidEquity";
  const today = new Date(); today.setHours(0,0,0,0);
  const close = new Date(`${fields.roundCloseDate}T00:00:00`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.roundCloseDate) || !(close > today)) return "invalidDate";
}
