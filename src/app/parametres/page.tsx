"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { getSettings, saveSettings, AppSettings } from "@/lib/settings";
import { toast } from "sonner";

export default function ParametresPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    setSettings(getSettings());
  }, []);

  if (!settings) return null;

  function update(patch: Partial<AppSettings>) {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev));
  }

  function handleSave() {
    if (settings) {
      saveSettings(settings);
      toast.success("Paramètres enregistrés");
    }
  }

  return (
    <main className="flex flex-col min-h-full max-w-lg mx-auto w-full">
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="text-sm text-muted-foreground"
        >
          ← Accueil
        </button>
        <h1 className="font-semibold">Paramètres</h1>
        <div className="w-12" />
      </div>

      <div className="p-4 space-y-6">
        {/* Entreprise */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
              Entreprise
            </h2>
            <div>
              <Label>Nom</Label>
              <Input
                value={settings.entrepriseNom}
                onChange={(e) => update({ entrepriseNom: e.target.value })}
                className="text-base py-5"
              />
            </div>
            <div>
              <Label>SIRET</Label>
              <Input
                value={settings.entrepriseSiret}
                onChange={(e) => update({ entrepriseSiret: e.target.value })}
                placeholder="12345678900099"
                className="text-base py-5"
                inputMode="numeric"
              />
            </div>
            <div>
              <Label>Téléphone</Label>
              <Input
                value={settings.entrepriseTel}
                onChange={(e) => update({ entrepriseTel: e.target.value })}
                placeholder="06 00 00 00 00"
                type="tel"
                className="text-base py-5"
              />
            </div>
            <div>
              <Label>Email</Label>
              <Input
                value={settings.entrepriseEmail}
                onChange={(e) => update({ entrepriseEmail: e.target.value })}
                placeholder="contact@entreprise.com"
                type="email"
                className="text-base py-5"
              />
            </div>
            <div>
              <Label>Adresse</Label>
              <Input
                value={settings.entrepriseAdresse}
                onChange={(e) => update({ entrepriseAdresse: e.target.value })}
                placeholder="123 rue..."
                className="text-base py-5"
              />
            </div>
          </CardContent>
        </Card>

        <Separator />

        {/* Tarifs */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
              Tarifs
            </h2>
            <div>
              <Label>Déplacement (€/km)</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="0.1"
                value={settings.tarifDeplacement}
                onChange={(e) =>
                  update({ tarifDeplacement: parseFloat(e.target.value) || 0 })
                }
                className="text-base py-5"
              />
            </div>
            <div>
              <Label>Main d'œuvre (€/h)</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="1"
                value={settings.tarifMainOeuvre}
                onChange={(e) =>
                  update({ tarifMainOeuvre: parseFloat(e.target.value) || 0 })
                }
                className="text-base py-5"
              />
            </div>
            <div>
              <Label>Majoration urgence (%)</Label>
              <Input
                type="number"
                inputMode="numeric"
                step="5"
                value={settings.majorationUrgence}
                onChange={(e) =>
                  update({
                    majorationUrgence: parseFloat(e.target.value) || 0,
                  })
                }
                className="text-base py-5"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Ex: 50 = tous les tarifs augmentent de 50% en urgence
              </p>
            </div>
          </CardContent>
        </Card>

        <Separator />

        {/* TVA */}
        <Card>
          <CardContent className="p-4 space-y-4">
            <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
              TVA par défaut
            </h2>
            <div>
              <Label>Code TVA</Label>
              <select
                value={settings.tvaCode}
                onChange={(e) => {
                  const code = e.target.value;
                  const taux =
                    code === "V5" ? 20 : code === "V4" ? 10 : code === "V1" ? 5.5 : 20;
                  update({ tvaCode: code, tvaTaux: taux });
                }}
                className="mt-1 w-full rounded-lg border border-input bg-transparent px-3 py-3 text-base outline-none focus:border-ring focus:ring-2 focus:ring-ring/50"
              >
                <option value="V5">V5 — Ventes 20%</option>
                <option value="V4">V4 — Ventes 10%</option>
                <option value="V1">V1 — Ventes 5.5%</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Button
          size="lg"
          className="w-full py-6 rounded-2xl text-base"
          onClick={handleSave}
        >
          Enregistrer
        </Button>
      </div>
    </main>
  );
}
