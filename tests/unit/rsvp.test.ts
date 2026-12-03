import { describe, expect, it } from "vitest";
import ar from "@/messages/ar.json";
import { csvCell, csvDate, rsvpCsv, rsvpInput, rsvpTotals, seatsTaken, type RsvpRow } from "@/lib/rsvp";

const row = (p: Partial<RsvpRow>): RsvpRow => ({
  id: "x",
  name: "Sami",
  status: "yes",
  seats: 1,
  ceremonyIds: [],
  message: null,
  createdAt: "2026-12-03T20:00:00Z",
  updatedAt: "2026-12-03T20:00:00Z",
  ...p,
});

describe("RSVP input", () => {
  it("cleans a yes and a no", () => {
    expect(rsvpInput.parse({ name: "  Sami ", status: "yes", seats: 0, ceremonyIds: ["a", "a"] })).toMatchObject({
      name: "Sami",
      seats: 1,
      ceremonyIds: ["a"],
      message: "",
    });
    expect(rsvpInput.parse({ name: "سلمى", status: "no", seats: 4, ceremonyIds: ["a"] })).toMatchObject({
      seats: 0,
      ceremonyIds: [],
    });
  });
  it("refuses an empty name, maybe, or too many seats", () => {
    expect(rsvpInput.safeParse({ name: " ", status: "yes", seats: 1 }).success).toBe(false);
    expect(rsvpInput.safeParse({ name: "A", status: "maybe", seats: 1 }).success).toBe(false);
    expect(rsvpInput.safeParse({ name: "A", status: "yes", seats: 21 }).success).toBe(false);
  });
});

describe("RSVP totals", () => {
  const rows = [
    row({ id: "1", seats: 3, ceremonyIds: ["henna"] }),
    row({ id: "2", seats: 2 }),
    row({ id: "3", status: "no", seats: 0 }),
  ];
  it("counts people, answers and ceremonies", () => {
    expect(rsvpTotals(rows, ["henna", "party"])).toEqual({
      replies: 3,
      yes: 2,
      no: 1,
      people: 5,
      perCeremony: { henna: 5, party: 2 },
    });
  });
  it("ignores the reply being changed for the guest cap", () => {
    expect(seatsTaken(rows)).toBe(5);
    expect(seatsTaken(rows, "1")).toBe(2);
  });
});

describe("RSVP export", () => {
  it("quotes cells and neutralises formulas", () => {
    expect(csvCell("Ben Salah; famille")).toBe('"Ben Salah; famille"');
    expect(csvCell('Il a dit "oui"')).toBe('"Il a dit ""oui"""');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell(3)).toBe("3");
  });
  it("writes a BOM, semicolons and Western digits", () => {
    const csv = rsvpCsv([ar.rsvps.name, ar.rsvps.seats], [["سلمى", 2]]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("سلمى;2\r\n");
    expect(csvDate("2026-12-03T22:48:00Z")).toBe("2026-12-03 23:48");
    expect(csvDate("2026-12-03T22:48:00Z")).toMatch(/^[0-9: -]+$/);
  });
});
