import { describe, expect, it } from "vitest";
import type { Ceremony } from "@/lib/content/schemas";
import { mapsUrl, venuesOf } from "@/lib/invitations/venues";

const cer = (id: string, venueName: string, more: Partial<Ceremony> = {}): Ceremony => ({
  id,
  kind: "custom",
  title: { fr: id },
  startsAt: "2027-04-02T20:00:00+01:00",
  timezone: "Africa/Tunis",
  venueName,
  ...more,
});
const ids = (list: Ceremony[]) => venuesOf(list).map((v) => v.ceremonies.map((c) => c.id));

describe("venues of an invitation", () => {
  it("gives every distinct place once, in the programme's order (Mohamed, Jan 1 2027)", () => {
    const list = [cer("outia", "Myway"), cer("contrat", "Myway "), cer("fete", "Raddison Blue", { address: "Tunis" })];
    expect(ids(list)).toEqual([["outia", "contrat"], ["fete"]]);
  });
  it("sees the same hall through capitals, accents and spaces", () => {
    expect(ids([cer("a", "Dar Zarrouk"), cer("b", "dar  zarroùk"), cer("c", "قاعة الياسمين"), cer("d", "قاعةُ الياسمين")])).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });
  it("keeps an address typed for only one of the ceremonies", () => {
    const [v, ...rest] = venuesOf([cer("a", "Myway"), cer("b", "Myway", { address: "La Marsa" })]);
    expect(rest).toEqual([]);
    expect(v.place.address).toBe("La Marsa");
  });
  it("keeps two branches with the same name apart", () => {
    const list = [cer("a", "Radisson", { address: "Tunis" }), cer("b", "Radisson", { address: "Hammamet" })];
    expect(ids(list)).toEqual([["a"], ["b"]]);
  });
  it("leaves out a place the host has not typed yet", () => {
    expect(ids([cer("a", ""), cer("b", "Myway")])).toEqual([["b"]]);
  });
  it("opens Google Maps on the pin, or on the name and address", () => {
    expect(mapsUrl(cer("a", "Myway", { address: "La Marsa" }))).toContain("query=Myway%20La%20Marsa");
    expect(mapsUrl(cer("a", "Myway", { lat: 36.8, lng: 10.3 }))).toContain("query=36.8%2C10.3");
  });
});
