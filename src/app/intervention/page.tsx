"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getBrouillons, saveBrouillon, deleteBrouillon, newBrouillonId } from "@/lib/brouillons";
import { Brouillon, Client, Produit } from "@/lib/types";
import { addToQueue, isOnline } from "@/lib/sync-queue";
import { getSettings } from "@/lib/settings";
import { generateRapportPDF, pdfToBase64 } from "@/lib/pdf";
import { StepClient } from "@/components/step-client";
import { StepPrestations } from "@/components/step-prestations";
import { StepPhotos } from "@/components/step-photos";
import { StepSignature } from "@/components/step-signature";
import { StepRecap } from "@/components/step-recap";
import { toast } from "sonner";

const STEPS = ["Client", "Prestations", "Photos", "Signature", "Récap"] as const;

function emptyBrouillon(): Brouillon {
  return {
    id: newBrouillonId(),
    clientNom: "",
    date: new Date().toISOString().split("T")[0],
    lignes: [],
    commentaire: "",
    urgence: false,
    photos: [],
    modeReglement: "Carte bleue",
  };
}

export default function InterventionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-full">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <InterventionContent />
    </Suspense>
  );
}

function InterventionContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [step, setStep] = useState(0);
  const [brouillon, setBrouillon] = useState<Brouillon>(emptyBrouillon);
  const [clients, setClients] = useState<Client[]>([]);
  const [produits, setProduits] = useState<Produit[]>([]);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{
    numero?: string;
    document?: string;
    offline?: boolean;
    pdfDataUri?: string;
  } | null>(null);

  useEffect(() => {
    const id = searchParams.get("id");
    if (id) {
      const found = getBrouillons().find((b) => b.id === id);
      if (found) setBrouillon(found);
    }
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/bleez/clients")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setClients(d))
      .catch(() => {});
    fetch("/api/bleez/produits")
      .then((r) => r.json())
      .then((d) => Array.isArray(d) && setProduits(d))
      .catch(() => {});
  }, []);

  const update = useCallback((patch: Partial<Brouillon>) => {
    setBrouillon((prev) => {
      const next = { ...prev, ...patch };
      saveBrouillon(next);
      return next;
    });
  }, []);

  const totalHT = brouillon.lignes.reduce(
    (s, l) => s + l.prixUnitaire * l.quantite,
    0
  );
  const totalTTC = brouillon.lignes.reduce(
    (s, l) => s + l.prixUnitaire * l.quantite * (1 + l.tauxTva / 100),
    0
  );

  function buildFacturePayload() {
    return {
      dateCreation: brouillon.date,
      modeReglement: brouillon.modeReglement,
      nature: "Facture",
      tiers: { compte: { numero: brouillon.clientCompte } },
      objet: brouillon.commentaire || undefined,
      prixHT: Math.round(totalHT * 100) / 100,
      prixTTC: Math.round(totalTTC * 100) / 100,
      lignes: brouillon.lignes.map((l) => ({
        typeLigne: "P" as const,
        codeProduit: l.codeProduit,
        libelle: l.libelle,
        prixUnitaire: l.prixUnitaire,
        quantite: l.quantite,
        codeTva: { code: l.codeTva },
        remise: 0,
      })),
    };
  }

  async function handleSubmit() {
    setSending(true);
    const settings = getSettings();

    // Generate PDF
    const pdf = generateRapportPDF(brouillon, settings, totalHT, totalTTC);
    const pdfBase64 = pdfToBase64(pdf);
    const pdfDataUri = pdf.output("datauristring");

    if (!isOnline()) {
      // Offline mode: queue everything
      addToQueue({ type: "facture", payload: buildFacturePayload() });

      addToQueue({
        type: "scan",
        payload: {
          nom: `Rapport ${brouillon.clientNom} ${brouillon.date}`,
          nature: "Vente Facture",
          fichier: pdfBase64,
        },
      });

      for (const photo of brouillon.photos) {
        addToQueue({
          type: "scan",
          payload: {
            nom: `Photo intervention ${brouillon.clientNom}`,
            nature: "Vente Facture",
            fichier: photo,
          },
        });
      }

      deleteBrouillon(brouillon.id);
      toast.success("Sauvegardé hors-ligne — sera envoyé au retour du réseau");
      setSent({ offline: true, pdfDataUri });
      setSending(false);
      return;
    }

    try {
      // Create invoice
      const res = await fetch("/api/bleez/factures", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildFacturePayload()),
      });
      const result = await res.json();

      if (!res.ok) throw new Error(result.error || "Erreur API");

      // Upload rapport PDF
      await fetch("/api/bleez/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: `Rapport ${result.numero || brouillon.clientNom}`,
          nature: "Vente Facture",
          fichier: pdfBase64,
        }),
      }).catch(() => {});

      // Upload photos
      for (const photo of brouillon.photos) {
        await fetch("/api/bleez/scans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nom: `Photo ${result.numero || brouillon.clientNom}`,
            nature: "Vente Facture",
            fichier: photo,
          }),
        }).catch(() => {});
      }

      // Upload signature
      if (brouillon.signature) {
        await fetch("/api/bleez/scans", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nom: `Signature ${result.numero || brouillon.clientNom}`,
            nature: "Vente Facture",
            fichier: brouillon.signature,
          }),
        }).catch(() => {});
      }

      deleteBrouillon(brouillon.id);
      toast.success("Facture créée avec succès");
      setSent({ ...result, pdfDataUri });
    } catch {
      toast.error("Erreur — sauvegardé en file d'attente");
      addToQueue({ type: "facture", payload: buildFacturePayload() });
      deleteBrouillon(brouillon.id);
      setSent({ offline: true, pdfDataUri });
    } finally {
      setSending(false);
    }
  }

  // Success screen
  if (sent) {
    return (
      <main className="flex flex-col items-center justify-center min-h-full p-6 max-w-lg mx-auto">
        <div className="text-center w-full">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold mb-2">
            {sent.offline ? "Sauvegardé" : "Facture créée"}
          </h1>

          {sent.numero && (
            <p className="text-muted-foreground mb-1">N° {sent.numero}</p>
          )}

          <p className="text-sm text-muted-foreground mb-8">
            {sent.offline
              ? "Sera envoyé automatiquement au retour du réseau"
              : "État : Brouillon (projet)"}
          </p>

          <div className="space-y-3 w-full">
            {sent.pdfDataUri && (
              <a
                href={sent.pdfDataUri}
                download={`rapport-${brouillon.clientNom}-${brouillon.date}.pdf`}
                className="block w-full"
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full py-6 rounded-2xl text-base"
                >
                  Télécharger le rapport PDF
                </Button>
              </a>
            )}

            {sent.document && (
              <a
                href={sent.document}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full"
              >
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full py-6 rounded-2xl text-base"
                >
                  Voir la facture Bleez
                </Button>
              </a>
            )}

            <Button
              size="lg"
              className="w-full py-6 rounded-2xl text-base"
              onClick={() => router.push("/")}
            >
              Retour à l'accueil
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col min-h-full max-w-lg mx-auto w-full">
      {/* Header with progress */}
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={() => (step > 0 ? setStep(step - 1) : router.push("/"))}
            className="text-sm text-muted-foreground min-h-[44px] flex items-center"
          >
            ← {step > 0 ? "Retour" : "Accueil"}
          </button>
          <span className="text-sm font-medium">
            {step + 1}/{STEPS.length} — {STEPS[step]}
          </span>
        </div>
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-500 ease-out"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Step content */}
      <div className="flex-1 p-4 pb-28">
        {step === 0 && (
          <StepClient
            brouillon={brouillon}
            clients={clients}
            onUpdate={update}
          />
        )}
        {step === 1 && (
          <StepPrestations
            brouillon={brouillon}
            produits={produits}
            onUpdate={update}
          />
        )}
        {step === 2 && (
          <StepPhotos brouillon={brouillon} onUpdate={update} />
        )}
        {step === 3 && (
          <StepSignature brouillon={brouillon} onUpdate={update} />
        )}
        {step === 4 && (
          <StepRecap
            brouillon={brouillon}
            totalHT={totalHT}
            totalTTC={totalTTC}
            onUpdate={update}
          />
        )}
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-background border-t p-4 max-w-lg mx-auto">
        {step < STEPS.length - 1 ? (
          <Button
            size="lg"
            className="w-full py-6 rounded-2xl text-base active:scale-[0.98] transition-transform"
            onClick={() => setStep(step + 1)}
            disabled={step === 0 && !brouillon.clientNom}
          >
            Suivant
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full py-6 rounded-2xl text-base active:scale-[0.98] transition-transform"
            onClick={handleSubmit}
            disabled={
              sending ||
              !brouillon.clientCompte ||
              brouillon.lignes.length === 0
            }
          >
            {sending ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Envoi en cours...
              </span>
            ) : (
              "Créer la facture (brouillon)"
            )}
          </Button>
        )}
      </div>
    </main>
  );
}
