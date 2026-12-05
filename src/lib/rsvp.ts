import { z } from "zod";

/**
 * Online RSVP (spec F-GST-01 and F-GST-02): what a guest sends, and the host's totals and export.
 * Pure functions, shared by the guest form, the server action and the host dashboard.
 */

export const RSVP_MAX_SEATS = 20;
export const RSVP_MAX_MESSAGE = 600;
export const RSVP_MAX_NAME = 80;

export const rsvpInput = z
  .object({
    name: z.string().trim().min(1).max(RSVP_MAX_NAME),
    status: z.enum(["yes", "no"]),
    seats: z.number().int().min(0).max(RSVP_MAX_SEATS),
    ceremonyIds: z.array(z.string().min(1).max(64)).max(10).default([]),
    message: z.string().trim().max(RSVP_MAX_MESSAGE).default(""),
  })
  .transform((r) =>
    r.status === "no"
      ? { ...r, seats: 0, ceremonyIds: [] }
      : { ...r, seats: Math.max(1, r.seats), ceremonyIds: [...new Set(r.ceremonyIds)] },
  );
export type RsvpInput = z.input<typeof rsvpInput>;
export type RsvpClean = z.output<typeof rsvpInput>;

export interface RsvpRow {
  id: string;
  name: string;
  status: "yes" | "no" | "maybe";
  seats: number;
  ceremonyIds: string[];
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RsvpTotals {
  replies: number;
  yes: number;
  no: number;
  /** People coming (sum of seats on "yes" replies). */
  people: number;
  /** People coming per ceremony id. A "yes" with no ceremony listed counts for every ceremony. */
  perCeremony: Record<string, number>;
}

export function rsvpTotals(rows: RsvpRow[], ceremonyIds: string[]): RsvpTotals {
  const perCeremony = Object.fromEntries(ceremonyIds.map((id) => [id, 0]));
  let yes = 0;
  let no = 0;
  let people = 0;
  for (const r of rows) {
    if (r.status === "yes") {
      yes++;
      people += r.seats;
      const ids = r.ceremonyIds.length ? r.ceremonyIds : ceremonyIds;
      for (const id of ids) if (id in perCeremony) perCeremony[id] += r.seats;
    } else if (r.status === "no") no++;
  }
  return { replies: rows.length, yes, no, people, perCeremony };
}

/** People already counted, without the reply being changed: used for the plan's guest cap. */
export function seatsTaken(rows: Pick<RsvpRow, "id" | "status" | "seats">[], exceptId?: string): number {
  return rows.reduce((n, r) => (r.status === "yes" && r.id !== exceptId ? n + r.seats : n), 0);
}

/** Quote a CSV cell; formulas are neutralised so a guest cannot inject one into the host's spreadsheet. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV for Excel and Google Sheets: UTF-8 with BOM (Arabic names display correctly in Excel) and
 * semicolons, which French-language Excel expects. Numbers and dates use Western digits.
 */
export function rsvpCsv(header: string[], lines: (string | number)[][]): string {
  return "﻿" + [header, ...lines].map((l) => l.map(csvCell).join(";")).join("\r\n") + "\r\n";
}

/** "2026-12-03 23:48" in the event's time zone, Western digits whatever the interface language. */
export function csvDate(iso: string, timeZone = "Africa/Tunis"): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    numberingSystem: "latn",
  }).formatToParts(new Date(iso));
  const p = (t: string) => parts.find((x) => x.type === t)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")} ${p("hour")}:${p("minute")}`;
}
