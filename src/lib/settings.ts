export interface AppSettings {
  tarifDeplacement: number; // €/km
  tarifMainOeuvre: number; // €/h
  majorationUrgence: number; // % (ex: 50 = +50%)
  entrepriseNom: string;
  entrepriseSiret: string;
  entrepriseTel: string;
  entrepriseEmail: string;
  entrepriseAdresse: string;
  tvaCode: string; // Code TVA par défaut (ex: "V5")
  tvaTaux: number; // Taux TVA par défaut (ex: 20)
}

const STORAGE_KEY = "patron-settings";

const DEFAULTS: AppSettings = {
  tarifDeplacement: 1.5,
  tarifMainOeuvre: 45,
  majorationUrgence: 50,
  entrepriseNom: "Rapide Dépannage Service",
  entrepriseSiret: "",
  entrepriseTel: "",
  entrepriseEmail: "",
  entrepriseAdresse: "",
  tvaCode: "V5",
  tvaTaux: 20,
};

export function getSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULTS;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return DEFAULTS;
  return { ...DEFAULTS, ...JSON.parse(raw) };
}

export function saveSettings(settings: AppSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export { DEFAULTS as DEFAULT_SETTINGS };
