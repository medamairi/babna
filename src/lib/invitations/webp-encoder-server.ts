/** Server stand-in for @jsquash/webp (see next.config.ts): photos are only encoded in the browser. */
export default async function encode(): Promise<ArrayBuffer> {
  throw new Error("The WebP encoder only runs in the browser");
}
