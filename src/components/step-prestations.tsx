"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Brouillon, Produit, LigneIntervention, MODES_REGLEMENT } from "@/lib/types";
import { getSettings, AppSettings, DEFAULT_SETTINGS } from "@/lib/settings";

interface Props {
  brouillon: Brouillon;
  produits: Produit[];
  onUpdate: (patch: Partial<Brouillon>) => void;
}

export function StepPrestations({ brouillon, produits, onUpdate }: Props) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    setSettings(getSettings());
  }, []);

  const [deplKm, setDeplKm] = useState(
    brouillon.lignes.find((l) => l.type === "deplacement")?.quantite?.toString() || ""
  );
  const [moHeures, setMoHeures] = useState(
    brouillon.lignes.find((l) => l.type === "main_oeuvre")?.quantite?.toString() || ""
  );
  const [showFourniture, setShowFourniture] = useState(false);
  const [fLibelle, setFLibelle] = useState("");
  const [fPrix, setFPrix] = useState("");
  const [fQte, setFQte] = useState("1");

  const urgenceMultiplier = brouillon.urgence
    ? 1 + settings.majorationUrgence / 100
    : 1;

  const TARIF_DEPL = settings.tarifDeplacement * urgenceMultiplier;
  const TARIF_MO = settings.tarifMainOeuvre * urgenceMultiplier;

  function rebuildLignes(
    depl: string,
    mo: string,
    fournitures: LigneIntervention[]
  ) {
    const lignes: LigneIntervention[] = [];

    if (depl && parseFloat(depl) > 0) {
      lignes.push({
        type: "deplacement",
        libelle: brouillon.urgence
          ? `Déplacement urgence (${depl} km)`
          : `Déplacement (${depl} km)`,
        quantite: parseFloat(depl),
        prixUnitaire: Math.round(TARIF_DEPL * 100) / 100,
        codeTva: settings.tvaCode,
        tauxTva: settings.tvaTaux,
      });
    }

    if (mo && parseFloat(mo) > 0) {
      lignes.push({
        type: "main_oeuvre",
        libelle: brouillon.urgence
          ? `Main d'œuvre urgence (${mo}h)`
          : `Main d'œuvre (${mo}h)`,
        quantite: parseFloat(mo),
        prixUnitaire: Math.round(TARIF_MO * 100) / 100,
        codeTva: settings.tvaCode,
        tauxTva: settings.tvaTaux,
      });
    }

    lignes.push(...fournitures);
    onUpdate({ lignes });
  }

  const fournitures = brouillon.lignes.filter((l) => l.type === "fourniture");

  function toggleUrgence() {
    onUpdate({ urgence: !brouillon.urgence });
    // Rebuild with new urgence state after a tick
    setTimeout(() => {
      rebuildLignes(deplKm, moHeures, fournitures);
    }, 0);
  }

  function addFourniture() {
    if (!fLibelle || !fPrix) return;
    const newF: LigneIntervention = {
      type: "fourniture",
      libelle: fLibelle,
      quantite: parseFloat(fQte) || 1,
      prixUnitaire: parseFloat(fPrix),
      codeTva: settings.tvaCode,
      tauxTva: settings.tvaTaux,
    };
    rebuildLignes(deplKm, moHeures, [...fournitures, newF]);
    setFLibelle("");
    setFPrix("");
    setFQte("1");
    setShowFourniture(false);
  }

  function removeFourniture(idx: number) {
    const updated = fournitures.filter((_, i) => i !== idx);
    rebuildLignes(deplKm, moHeures, updated);
  }

  function selectProduit(p: Produit) {
    const newF: LigneIntervention = {
      type: "fourniture",
      libelle: p.designation,
      quantite: 1,
      prixUnitaire: p.prix,
      codeTva: p.codeTva.code,
      tauxTva: p.codeTva.tauxTva,
      codeProduit: p.code,
    };
    rebuildLignes(deplKm, moHeures, [...fournitures, newF]);
  }

  const totalHT = brouillon.lignes.reduce(
    (s, l) => s + l.prixUnitaire * l.quantite,
    0
  );

  return (
    <div className="space-y-5">
      {/* Urgence toggle */}
      <button
        className={`w-full p-4 rounded-xl border-2 text-left transition-all active:scale-[0.98] ${
          brouillon.urgence
            ? "border-destructive bg-destructive/5"
            : "border-muted"
        }`}
        onClick={toggleUrgence}
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold">
            {brouillon.urgence ? "Urgence activée" : "Urgence"}
          </span>
          <div
            className={`w-12 h-7 rounded-full relative transition-colors ${
              brouillon.urgence ? "bg-destructive" : "bg-muted"
            }`}
          >
            <div
              className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                brouillon.urgence ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {brouillon.urgence
            ? `+${settings.majorationUrgence}% sur déplacement et main d'œuvre`
            : "Activer si intervention urgente"}
        </p>
      </button>

      {/* Déplacement */}
      <div>
        <Label htmlFor="depl" className="text-base font-semibold">
          Déplacement
        </Label>
        <div className="flex items-center gap-2 mt-1">
          <Input
            id="depl"
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={deplKm}
            onChange={(e) => {
              setDeplKm(e.target.value);
              rebuildLignes(e.target.value, moHeures, fournitures);
            }}
            className="text-base py-5 flex-1"
          />
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            km × {TARIF_DEPL.toFixed(2)}€ ={" "}
            <strong>
              {(parseFloat(deplKm || "0") * TARIF_DEPL).toFixed(2)}€
            </strong>
          </span>
        </div>
      </div>

      {/* Main d'oeuvre */}
      <div>
        <Label htmlFor="mo" className="text-base font-semibold">
          Main d'œuvre
        </Label>
        <div className="flex items-center gap-2 mt-1">
          <Input
            id="mo"
            type="number"
            inputMode="decimal"
            placeholder="0"
            value={moHeures}
            onChange={(e) => {
              setMoHeures(e.target.value);
              rebuildLignes(deplKm, e.target.value, fournitures);
            }}
            className="text-base py-5 flex-1"
          />
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            h × {TARIF_MO.toFixed(2)}€ ={" "}
            <strong>
              {(parseFloat(moHeures || "0") * TARIF_MO).toFixed(2)}€
            </strong>
          </span>
        </div>
      </div>

      {/* Fournitures */}
      <div>
        <Label className="text-base font-semibold">Fournitures</Label>

        {fournitures.length > 0 && (
          <div className="space-y-1 mt-2">
            {fournitures.map((f, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
              >
                <div>
                  <p className="text-sm font-medium">{f.libelle}</p>
                  <p className="text-xs text-muted-foreground">
                    {f.quantite} × {f.prixUnitaire.toFixed(2)}€
                  </p>
                </div>
                <button
                  onClick={() => removeFourniture(i)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-muted-foreground hover:text-destructive"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Quick add from catalogue */}
        {produits.length > 0 && !showFourniture && (
          <div className="flex flex-wrap gap-2 mt-2">
            {produits.map((p) => (
              <button
                key={p.code}
                onClick={() => selectProduit(p)}
                className="text-xs px-3 py-2 rounded-full border hover:bg-accent transition-colors min-h-[36px]"
              >
                {p.designation} ({p.prix}€)
              </button>
            ))}
          </div>
        )}

        <Button
          variant="outline"
          size="sm"
          className="mt-2 min-h-[44px]"
          onClick={() => setShowFourniture(!showFourniture)}
        >
          {showFourniture ? "Annuler" : "+ Fourniture libre"}
        </Button>

        {showFourniture && (
          <div className="space-y-2 mt-2 p-3 border rounded-xl">
            <Input
              placeholder="Libellé"
              value={fLibelle}
              onChange={(e) => setFLibelle(e.target.value)}
              className="text-base py-5"
            />
            <div className="flex gap-2">
              <Input
                placeholder="Prix unit."
                type="number"
                inputMode="decimal"
                value={fPrix}
                onChange={(e) => setFPrix(e.target.value)}
                className="text-base py-5"
              />
              <Input
                placeholder="Qté"
                type="number"
                inputMode="decimal"
                value={fQte}
                onChange={(e) => setFQte(e.target.value)}
                className="w-24 text-base py-5"
              />
            </div>
            <Button
              size="sm"
              onClick={addFourniture}
              disabled={!fLibelle || !fPrix}
              className="min-h-[44px] w-full"
            >
              Ajouter
            </Button>
          </div>
        )}
      </div>

      {/* Mode de règlement */}
      <div>
        <Label className="text-base font-semibold">Mode de règlement</Label>
        <select
          value={brouillon.modeReglement}
          onChange={(e) => onUpdate({ modeReglement: e.target.value })}
          className="mt-1 w-full rounded-lg border border-input bg-transparent px-3 py-3 text-base outline-none focus:border-ring focus:ring-2 focus:ring-ring/50 min-h-[48px]"
        >
          {MODES_REGLEMENT.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Commentaire */}
      <div>
        <Label htmlFor="comment" className="text-base font-semibold">
          Commentaire
        </Label>
        <Textarea
          id="comment"
          value={brouillon.commentaire}
          onChange={(e) => onUpdate({ commentaire: e.target.value })}
          placeholder="Description de l'intervention..."
          className="mt-1 text-base"
          rows={3}
        />
      </div>

      {/* Total flottant */}
      {totalHT > 0 && (
        <div className="bg-primary/5 rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-primary">
            {totalHT.toFixed(2)}€ HT
          </p>
          {brouillon.urgence && (
            <p className="text-xs text-destructive mt-1">
              Majoration urgence +{settings.majorationUrgence}% incluse
            </p>
          )}
        </div>
      )}
    </div>
  );
}
