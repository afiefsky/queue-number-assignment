import { describe, expect, it } from "vitest";
import { queueDayForNow } from "./queue-day.js";

describe("queueDayForNow", () => {
  it("formats date in configured timezone", () => {
    const day = queueDayForNow(new Date("2026-08-02T10:00:00Z"));
    expect(day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
