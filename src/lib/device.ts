/** Decide between the 3D and the 2D opening (NF-02). Runs in the browser only. */
export interface DeviceSignals {
  reducedMotion: boolean;
  saveData: boolean;
  slowNetwork: boolean;
  deviceMemoryGb?: number;
  cores?: number;
  webgl: boolean;
}

export function readDeviceSignals(): DeviceSignals {
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    webgl = Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webgl = false;
  }
  return {
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    saveData: Boolean(nav.connection?.saveData),
    slowNetwork: ["slow-2g", "2g", "3g"].includes(nav.connection?.effectiveType ?? ""),
    deviceMemoryGb: nav.deviceMemory,
    cores: nav.hardwareConcurrency,
    webgl,
  };
}

export function canUse3D(s: DeviceSignals): boolean {
  if (!s.webgl || s.reducedMotion || s.saveData || s.slowNetwork) return false;
  if (s.deviceMemoryGb !== undefined && s.deviceMemoryGb < 3) return false;
  if (s.cores !== undefined && s.cores < 4) return false;
  return true;
}
