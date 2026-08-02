import { config } from "../config.js";

export function queueDayForNow(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: config.queueDayTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
