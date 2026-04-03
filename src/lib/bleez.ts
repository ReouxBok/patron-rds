const AUTH_URL = process.env.BLEEZ_AUTH_URL!;
const API_URL = process.env.BLEEZ_API_URL!;
const CLIENT_ID = process.env.BLEEZ_CLIENT_ID!;
const CLIENT_SECRET = process.env.BLEEZ_CLIENT_SECRET!;
const USERNAME = process.env.BLEEZ_USERNAME!;
const PASSWORD = process.env.BLEEZ_PASSWORD!;
const DOSSIER_CLE = process.env.BLEEZ_DOSSIER_CLE!;
const SIRET_EMETTEUR = process.env.BLEEZ_SIRET_EMETTEUR!;

let cachedToken: string | null = null;
let tokenExpiresAt = 0;

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const res = await fetch(AUTH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      grant_type: "password",
      username: USERNAME,
      password: PASSWORD,
    }),
  });

  if (!res.ok) {
    throw new Error(`Auth failed: ${res.status}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  // Refresh 30s before expiry
  tokenExpiresAt = Date.now() + (data.expires_in - 30) * 1000;
  return cachedToken!;
}

async function bleezFetch(path: string, options: RequestInit = {}) {
  const token = await getToken();
  const url = `${API_URL}/API/rest/v2/dossiers/${DOSSIER_CLE}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bleez API error ${res.status}: ${text}`);
  }

  return res.json();
}

// --- Clients ---

export async function getClients() {
  return bleezFetch("/clients");
}

export async function createClient(client: {
  nom: string;
  telephone?: string;
  mail?: string;
  adresseFacturation?: {
    adresse1?: string;
    codePostal?: string;
    ville?: string;
  };
  echeance: { modeReglement: string };
  compte: { numero: string; intitule: string };
}) {
  return bleezFetch("/clients", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ langue: "FR", ...client }),
  });
}

// --- Produits ---

export async function getProduits() {
  return bleezFetch("/produits");
}

// --- Codes TVA ---

export async function getCodesTva() {
  return bleezFetch("/CodeTva");
}

// --- Factures ---

export async function getFactures(params?: Record<string, string>) {
  const query = params ? "?" + new URLSearchParams(params).toString() : "";
  return bleezFetch(`/factures/list${query}`);
}

export interface LigneFacture {
  typeLigne: "P" | "C" | "ST";
  codeProduit?: string;
  libelle: string;
  prixUnitaire: number;
  quantite: number;
  codeTva?: { code: string };
  remise?: number;
}

export interface CreateFacturePayload {
  dateCreation: string;
  modeReglement: string;
  nature: "Facture" | "Avoir";
  tiers: { compte: { numero: string } };
  objet?: string;
  note?: string;
  prixHT: number;
  prixTTC: number;
  lignes: LigneFacture[];
}

export async function createFacture(payload: CreateFacturePayload) {
  return bleezFetch("/factures", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      etat: "P", // TOUJOURS brouillon
      siretEmetteur: SIRET_EMETTEUR,
      afficheTVA: true,
      devise: "EUR",
      tauxChange: 1,
    }),
  });
}

// --- Devis ---

export async function createDevis(payload: CreateFacturePayload) {
  return bleezFetch("/devis", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...payload,
      siretEmetteur: SIRET_EMETTEUR,
      afficheTVA: true,
      devise: "EUR",
    }),
  });
}

// --- Scans ---

export async function uploadScan(scan: {
  nom: string;
  nature: string;
  fichier: string; // Base64
}) {
  const token = await getToken();
  const res = await fetch(`${API_URL}/API/rest/v2/scans/`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      idChiffreDossier: DOSSIER_CLE,
      ...scan,
      analytique: [],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Bleez scan upload error ${res.status}: ${text}`);
  }

  return res.json();
}

export { DOSSIER_CLE, SIRET_EMETTEUR };
