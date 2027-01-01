import type { Ceremony } from "@/lib/content/schemas";

/** One place guests must find, with every ceremony held there. */
export interface Venue {
  /** The ceremony that describes the place best (name, address, map pin). */
  place: Ceremony;
  ceremonies: Ceremony[];
}

/** "My Way " and "myway" are the same hall: letters and digits only, no accents or Arabic vowel marks. */
const plain = (v: string | undefined) =>
  (v ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

const pin = (c: Ceremony) => (c.lat !== undefined && c.lng !== undefined ? `${c.lat},${c.lng}` : "");

/** Two values agree when they are equal or when one of them was left empty. */
const agree = (a: string, b: string) => !a || !b || a === b;

/**
 * Every distinct place of an invitation, in the order of the programme. Ceremonies in the same hall share one entry;
 * the same name with two different addresses stays two places (two branches of one hotel).
 */
export function venuesOf(ceremonies: Ceremony[]): Venue[] {
  const venues: Venue[] = [];
  for (const c of ceremonies) {
    const name = plain(c.venueName);
    if (!name) continue;
    const same = venues.find(
      ({ place }) =>
        plain(place.venueName) === name &&
        agree(plain(place.address), plain(c.address)) &&
        agree(pin(place), pin(c)),
    );
    if (!same) {
      venues.push({ place: c, ceremonies: [c] });
      continue;
    }
    same.ceremonies.push(c);
    // the host often types the address once only: keep whatever each ceremony adds
    const { place } = same;
    same.place = {
      ...place,
      address: place.address || c.address,
      ...(pin(place) ? {} : { lat: c.lat, lng: c.lng }),
    };
  }
  return venues;
}

/** Google Maps only: Waze is not used in Tunisia (Mohamed, Dec 20 2026). */
export function mapsUrl(c: Pick<Ceremony, "venueName" | "address" | "lat" | "lng">): string {
  const where =
    c.lat !== undefined && c.lng !== undefined ? `${c.lat},${c.lng}` : `${c.venueName} ${c.address ?? ""}`.trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;
}
