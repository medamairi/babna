/** Pictures lighter than this are sent untouched. */
const LIGHT_BYTES = 900 * 1024;
/** Longest side after reduction: an iPhone screenshot (about 2800 px) stays easy to read. */
const MAX_SIDE = 2400;

/**
 * Makes a heavy payment screenshot or photo lighter on the device, so it goes through fast on a phone connection.
 * Anything that cannot be reduced (PDF, unreadable file) is sent as it is: the server checks it.
 */
export async function lightenProof(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= LIGHT_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    const ctx = canvas.getContext("2d")!;
    // JPEG has no transparency.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    if (!blob || blob.type !== "image/jpeg" || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}
