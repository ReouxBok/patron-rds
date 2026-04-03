export interface Client {
  nom: string;
  langue: string;
  telephone: string | null;
  mail: string | null;
  note: string | null;
  adresseFacturation: {
    adresse1: string | null;
    codePostal: string | null;
    ville: string | null;
  } | null;
  echeance: {
    modeReglement: string;
  };
  compte: {
    intitule: string;
    numero: string;
  };
}

export interface Produit {
  code: string;
  designation: string;
  prix: number;
  codeTva: {
    code: string;
    libelle: string;
    tauxTva: number;
  };
}

export interface LigneIntervention {
  type: "deplacement" | "main_oeuvre" | "fourniture";
  libelle: string;
  quantite: number;
  prixUnitaire: number;
  codeTva: string;
  tauxTva: number;
  codeProduit?: string;
}

export interface Brouillon {
  id: string;
  clientNom: string;
  clientCompte?: string;
  date: string;
  lignes: LigneIntervention[];
  commentaire: string;
  urgence: boolean;
  photos: string[]; // Base64
  signature?: string; // Base64
  reference?: string;
  modeReglement: string;
}

export interface Facture {
  numero: string;
  dateCreation: string;
  etat: string;
  prixHT: number;
  prixTTC: number;
  nature: string;
  tiers: {
    nom: string;
    compte: { numero: string };
  };
  document?: string;
}

export const MODES_REGLEMENT = [
  "Carte bleue",
  "Chèque",
  "Espèces",
  "Virement",
  "Prélèvement",
] as const;

export const TVA_VENTE_20 = { code: "V5", taux: 20 };
export const TVA_VENTE_10 = { code: "V4", taux: 10 };
export const TVA_VENTE_55 = { code: "V1", taux: 5.5 };
