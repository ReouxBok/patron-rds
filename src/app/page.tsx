"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getBrouillons, deleteBrouillon, saveBrouillon, newBrouillonId } from "@/lib/brouillons";
import { getQueue, processQueue, isOnline } from "@/lib/sync-queue";
import { Brouillon, Facture } from "@/lib/types";
import { toast } from "sonner";

export default function Home() {
  const router = useRouter();
  const [brouillons, setBrouillons] = useState<Brouillon[]>([]);
  const [factures, setFactures] = useState<Facture[]>([]);
  const [loading, setLoading] = useState(true);
  const [online, setOnline] = useState(true);
  const [queueCount, setQueueCount] = useState(0);

  useEffect(() => {
    setBrouillons(getBrouillons());
    setQueueCount(getQueue().length);
    setOnline(isOnline());

    const handleOnline = () => {
      setOnline(true);
      toast.success("Connexion rétablie");
      handleSync();
    };
    const handleOffline = () => {
      setOnline(false);
      toast.warning("Mode hors-ligne activé");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    fetch("/api/bleez/factures")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setFactures(data.slice(0, 10));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));

    // Auto-sync on load
    if (isOnline() && getQueue().length > 0) {
      handleSync();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  async function handleSync() {
    const queue = getQueue();
    if (queue.length === 0) return;

    toast.loading("Synchronisation en cours...");
    const result = await processQueue();
    toast.dismiss();

    if (result.success > 0) {
      toast.success(`${result.success} élément(s) synchronisé(s)`);
    }
    if (result.failed > 0) {
      toast.error(`${result.failed} erreur(s) de synchronisation`);
    }
    setQueueCount(getQueue().length);
  }

  function handleDeleteBrouillon(id: string) {
    if (!confirm("Supprimer ce brouillon ?")) return;
    deleteBrouillon(id);
    setBrouillons(getBrouillons());
    toast.success("Brouillon supprimé");
  }

  function handleDuplicate(f: Facture) {
    const brouillon: Brouillon = {
      id: newBrouillonId(),
      clientNom: f.tiers?.nom || "",
      clientCompte: f.tiers?.compte?.numero,
      date: new Date().toISOString().split("T")[0],
      lignes: [],
      commentaire: "",
      urgence: false,
      photos: [],
      modeReglement: "Carte bleue",
    };
    saveBrouillon(brouillon);
    toast.success("Intervention dupliquée en brouillon");
    router.push(`/intervention?id=${brouillon.id}`);
  }

  return (
    <main className="flex flex-col min-h-full p-4 pb-8 max-w-lg mx-auto w-full">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Rapide Dépannage Service
          </h1>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <button
          onClick={() => router.push("/parametres")}
          className="p-2 rounded-lg hover:bg-accent text-muted-foreground transition-colors"
          aria-label="Paramètres"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
      </div>

      {/* Status bar */}
      {(!online || queueCount > 0) && (
        <div
          className={`mb-4 p-3 rounded-xl text-sm flex items-center justify-between ${
            online ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-800"
          }`}
        >
          <span>
            {!online
              ? "Hors-ligne — les données seront envoyées au retour du réseau"
              : `${queueCount} envoi(s) en attente`}
          </span>
          {online && queueCount > 0 && (
            <button
              onClick={handleSync}
              className="font-semibold underline ml-2"
            >
              Synchroniser
            </button>
          )}
        </div>
      )}

      {/* CTA Principal */}
      <Button
        size="lg"
        className="w-full py-8 text-lg font-semibold mb-6 rounded-2xl shadow-lg active:scale-[0.98] transition-transform"
        onClick={() => router.push("/intervention")}
      >
        + Nouvelle intervention
      </Button>

      {/* Brouillons */}
      {brouillons.length > 0 && (
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Brouillons
            </h2>
            <Badge variant="secondary">{brouillons.length}</Badge>
          </div>
          <div className="space-y-2">
            {brouillons.map((b) => (
              <Card
                key={b.id}
                className="shadow-sm active:scale-[0.99] transition-transform"
              >
                <CardContent className="flex items-center justify-between p-4">
                  <button
                    className="flex-1 text-left min-h-[44px]"
                    onClick={() => router.push(`/intervention?id=${b.id}`)}
                  >
                    <p className="font-medium">{b.clientNom || "Sans nom"}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(b.date).toLocaleDateString("fr-FR")}
                      {b.lignes.length > 0 &&
                        ` — ${b.lignes.reduce((s, l) => s + l.prixUnitaire * l.quantite, 0).toFixed(0)}€ HT`}
                    </p>
                  </button>
                  <button
                    onClick={() => handleDeleteBrouillon(b.id)}
                    className="text-muted-foreground hover:text-destructive min-w-[44px] min-h-[44px] flex items-center justify-center text-sm"
                  >
                    Suppr.
                  </button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <Separator className="mb-6" />

      {/* Dernières factures */}
      <section>
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
          Dernières interventions
        </h2>

        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : factures.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Aucune facture
          </div>
        ) : (
          <div className="space-y-2">
            {factures.map((f, i) => (
              <Card
                key={i}
                className="shadow-sm active:scale-[0.99] transition-transform"
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{f.tiers?.nom || "—"}</p>
                      <p className="text-sm text-muted-foreground">
                        {f.dateCreation} — {f.numero}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">
                        {f.prixTTC?.toFixed(2)}€
                      </p>
                      <Badge
                        variant={
                          f.etat === "COMPTABILISEE" ? "default" : "secondary"
                        }
                        className="text-xs"
                      >
                        {f.etat === "COMPTABILISEE" ? "Validée" : "Brouillon"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2 pt-2 border-t">
                    <button
                      onClick={() => handleDuplicate(f)}
                      className="text-xs text-primary font-medium min-h-[36px] px-2"
                    >
                      Dupliquer
                    </button>
                    {f.document && (
                      <a
                        href={f.document}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary font-medium min-h-[36px] px-2 flex items-center"
                      >
                        Voir PDF
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
