"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Brouillon, Client } from "@/lib/types";

interface Props {
  brouillon: Brouillon;
  clients: Client[];
  onUpdate: (patch: Partial<Brouillon>) => void;
}

export function StepClient({ brouillon, clients, onUpdate }: Props) {
  const [search, setSearch] = useState(brouillon.clientNom || "");
  const [showNew, setShowNew] = useState(false);
  const [newNom, setNewNom] = useState("");
  const [newTel, setNewTel] = useState("");

  const filtered = search.length >= 2
    ? clients.filter((c) =>
        c.nom.toLowerCase().includes(search.toLowerCase())
      )
    : [];

  const recentClients = clients.slice(0, 5);

  function selectClient(c: Client) {
    setSearch(c.nom);
    onUpdate({
      clientNom: c.nom,
      clientCompte: c.compte.numero,
    });
  }

  async function handleCreateClient() {
    if (!newNom) return;
    const numero = `411${newNom.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 8)}`;
    try {
      await fetch("/api/bleez/clients", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nom: newNom.toUpperCase(),
          telephone: newTel || undefined,
          echeance: { modeReglement: "Carte bleue" },
          compte: { numero, intitule: newNom.toUpperCase() },
        }),
      });
      onUpdate({ clientNom: newNom.toUpperCase(), clientCompte: numero });
      setSearch(newNom.toUpperCase());
      setShowNew(false);
    } catch {
      alert("Erreur lors de la création du client");
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="search-client" className="text-base font-semibold mb-2 block">
          Client
        </Label>
        <Input
          id="search-client"
          placeholder="Rechercher un client..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            if (e.target.value !== brouillon.clientNom) {
              onUpdate({ clientNom: "", clientCompte: undefined });
            }
          }}
          className="text-base py-6"
          autoFocus
        />
      </div>

      {/* Search results */}
      {search.length >= 2 && !brouillon.clientCompte && (
        <div className="space-y-1">
          {filtered.length > 0 ? (
            filtered.map((c) => (
              <Card
                key={c.compte.numero}
                className="cursor-pointer hover:bg-accent transition-colors"
                onClick={() => selectClient(c)}
              >
                <CardContent className="p-3">
                  <p className="font-medium">{c.nom}</p>
                  {c.telephone && (
                    <p className="text-sm text-muted-foreground">{c.telephone}</p>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <p className="text-sm text-muted-foreground py-2">
              Aucun client trouvé
            </p>
          )}
        </div>
      )}

      {/* Recent clients */}
      {!brouillon.clientCompte && search.length < 2 && recentClients.length > 0 && (
        <div>
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">
            Clients récents
          </p>
          <div className="space-y-1">
            {recentClients.map((c) => (
              <Card
                key={c.compte.numero}
                className="cursor-pointer hover:bg-accent transition-colors"
                onClick={() => selectClient(c)}
              >
                <CardContent className="p-3">
                  <p className="font-medium">{c.nom}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Selected indicator */}
      {brouillon.clientCompte && (
        <div className="bg-primary/5 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="font-semibold text-primary">{brouillon.clientNom}</p>
            <p className="text-sm text-muted-foreground">{brouillon.clientCompte}</p>
          </div>
          <button
            className="text-sm text-muted-foreground"
            onClick={() => {
              setSearch("");
              onUpdate({ clientNom: "", clientCompte: undefined });
            }}
          >
            Changer
          </button>
        </div>
      )}

      {/* New client */}
      {!brouillon.clientCompte && (
        <>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setShowNew(!showNew)}
          >
            {showNew ? "Annuler" : "+ Nouveau client"}
          </Button>

          {showNew && (
            <div className="space-y-3 p-4 border rounded-xl">
              <div>
                <Label htmlFor="new-nom">Nom *</Label>
                <Input
                  id="new-nom"
                  value={newNom}
                  onChange={(e) => setNewNom(e.target.value)}
                  placeholder="Nom du client"
                  className="text-base py-5"
                />
              </div>
              <div>
                <Label htmlFor="new-tel">Téléphone</Label>
                <Input
                  id="new-tel"
                  value={newTel}
                  onChange={(e) => setNewTel(e.target.value)}
                  placeholder="06 00 00 00 00"
                  type="tel"
                  className="text-base py-5"
                />
              </div>
              <Button onClick={handleCreateClient} disabled={!newNom} className="w-full">
                Créer le client
              </Button>
            </div>
          )}
        </>
      )}

      {/* Reference */}
      <div>
        <Label htmlFor="reference">Référence (optionnel)</Label>
        <Input
          id="reference"
          value={brouillon.reference || ""}
          onChange={(e) => onUpdate({ reference: e.target.value })}
          placeholder="N° bon de commande, réf..."
          className="text-base py-5"
        />
      </div>
    </div>
  );
}
