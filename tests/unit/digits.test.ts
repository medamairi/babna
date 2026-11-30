import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatDate, formatNumber } from "@/lib/i18n/config";
import { formatTnd } from "@/lib/payments/order-state";

// Arabic-Indic (U+0660-0669) and Persian (U+06F0-06F9) digits are not used anywhere.
const EASTERN = /[٠-٩۰-۹]/;

describe("Western digits in Arabic", () => {
  it("formats numbers, prices, dates and times with 0-9", () => {
    expect(formatNumber(1234567, "ar")).not.toMatch(EASTERN);
    expect(formatNumber(21, "ar")).toContain("21");
    expect(formatTnd(129000, "ar")).toMatch(/129/);
    expect(formatTnd(129000, "ar")).not.toMatch(EASTERN);
    const d = new Date("2027-07-10T20:00:00Z");
    const s = formatDate(d, "ar", {
      timeZone: "Africa/Tunis",
      weekday: "long",
      day: "numeric",
      month: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    expect(s).toMatch(/10/);
    expect(s).toMatch(/21:00/);
    expect(s).not.toMatch(EASTERN);
  });
  it("has no Eastern Arabic digits in the Arabic messages", () => {
    expect(readFileSync("src/messages/ar.json", "utf8")).not.toMatch(EASTERN);
  });
});
