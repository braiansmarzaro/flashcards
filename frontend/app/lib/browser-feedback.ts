export function triggerHaptic(milliseconds = 10): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(milliseconds);
  } catch {
    // Haptics are optional and never affect the command outcome.
  }
}