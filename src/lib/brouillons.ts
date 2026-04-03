import { Brouillon } from "./types";

const STORAGE_KEY = "patron-brouillons";

export function getBrouillons(): Brouillon[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export function saveBrouillon(brouillon: Brouillon) {
  const all = getBrouillons();
  const idx = all.findIndex((b) => b.id === brouillon.id);
  if (idx >= 0) {
    all[idx] = brouillon;
  } else {
    all.unshift(brouillon);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function deleteBrouillon(id: string) {
  const all = getBrouillons().filter((b) => b.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}

export function newBrouillonId(): string {
  return `b-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
