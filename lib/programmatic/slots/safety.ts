// lib/programmatic/slots/safety.ts

export async function tryCatchPhase<T>(label: string, fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (err) {
    console.error(`[Phase31][SAFE FAIL] ${label} failed:`, err);
    return null;
  }
}
