/** Normalise a Tunisian or international number for wa.me: digits only, with country code. */
export function normalisePhone(phone: string, defaultCountry = "216"): string {
  let digits = phone.replace(/[^0-9+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.length === 8) digits = defaultCountry + digits; // Tunisian local number
  return digits.replace(/\D/g, "");
}

/**
 * Mabrouk box (F-GST-03): opens WhatsApp with the guest's message ready to send to the host.
 * Free wa.me link, no WhatsApp API.
 */
export function mabroukLink(hostPhone: string, message: string, guestName?: string): string {
  const text = guestName ? `${message.trim()}\n— ${guestName.trim()}` : message.trim();
  return `https://wa.me/${normalisePhone(hostPhone)}?text=${encodeURIComponent(text)}`;
}

/** Share an invitation link on WhatsApp (share kit, F-LIV-05). */
export function shareLink(url: string, text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}
