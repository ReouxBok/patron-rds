"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Brouillon } from "@/lib/types";

interface Props {
  brouillon: Brouillon;
  totalHT: number;
  totalTTC: number;
  onUpdate: (patch: Partial<Brouillon>) => void;
}

export function StepRecap({ brouillon, totalHT, totalTTC }: Props) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold">Récapitulatif</h2>

      {/* Client */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
            Client
          </p>
          <p className="font-semibold text-lg">{brouillon.clientNom}</p>
          {brouillon.reference && (
            <p className="text-sm text-muted-foreground">
              Réf: {brouillon.reference}
            </p>
          )}
        </CardContent>
      </Card>

      {/* Lignes */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">
            Prestations
          </p>
          <div className="space-y-2">
            {brouillon.lignes.map((l, i) => (
              <div key={i} className="flex justify-between items-start">
                <div className="flex-1">
                  <p className="text-sm font-medium">{l.libelle}</p>
                  <p className="text-xs text-muted-foreground">
                    {l.quantite} × {l.prixUnitaire.toFixed(2)}€
                    {l.tauxTva > 0 && ` (TVA ${l.tauxTva}%)`}
                  </p>
                </div>
                <p className="text-sm font-semibold">
                  {(l.quantite * l.prixUnitaire).toFixed(2)}€
                </p>
              </div>
            ))}
          </div>

          <Separator className="my-3" />

          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Total HT</span>
            <span className="font-semibold">{totalHT.toFixed(2)}€</span>
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-sm font-bold">Total TTC</span>
            <span className="text-lg font-bold text-primary">
              {totalTTC.toFixed(2)}€
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Infos */}
      <Card>
        <CardContent className="p-4 space-y-2">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Date</span>
            <span className="text-sm">{brouillon.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Règlement</span>
            <span className="text-sm">{brouillon.modeReglement}</span>
          </div>
          {brouillon.urgence && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Urgence</span>
              <Badge variant="destructive" className="text-xs">
                Oui
              </Badge>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Photos</span>
            <span className="text-sm">{brouillon.photos.length}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Signature</span>
            <span className="text-sm">
              {brouillon.signature ? "Oui" : "Non"}
            </span>
          </div>
        </CardContent>
      </Card>

      {brouillon.commentaire && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Commentaire
            </p>
            <p className="text-sm">{brouillon.commentaire}</p>
          </CardContent>
        </Card>
      )}

      <div className="bg-primary/5 rounded-xl p-4 text-center">
        <p className="text-sm text-muted-foreground">
          La facture sera créée en mode <strong>brouillon</strong>
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Elle devra être validée dans Bleez pour être comptabilisée
        </p>
      </div>
    </div>
  );
}
