import type { SavedResult } from "./types";

const KEY = "relearn:last";

export function loadResult(): SavedResult | null {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as SavedResult;
    if (!parsed.selectedUnitId || !parsed.status) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveResult(result: SavedResult): void {
  localStorage.setItem(KEY, JSON.stringify(result));
}
